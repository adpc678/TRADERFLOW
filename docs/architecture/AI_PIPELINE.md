# AI Pipeline

The pipeline is six independent Python modules under `apps/api/app/pipeline/`, each with a typed input/output contract (Pydantic models). Every module is unit-testable in isolation and callable both from the scheduled worker and from a CLI script for manual/backfill runs. Modules communicate only through these contracts — no module reaches into another's internals or directly into the database (persistence happens at the orchestrator level, between module calls).

```mermaid
flowchart LR
    A[1. Data Collection] --> B[2. Entity Extraction]
    B --> C[3. Relationship Graph]
    C --> D[4. Reasoning Engine]
    D --> E[5. Confidence Engine]
    E --> F[6. Report Generator]
    F --> DB[(PostgreSQL)]
```

## 1. Data Collection

**Responsibility:** poll configured sources (news APIs, press releases, filings) for new events relevant to the MVP entity universe, normalize them into a common `RawEvent` shape.

- Input: source configuration (per-source adapter: RSS, API, scraper)
- Output: `RawEvent { source_url, publisher, title, published_at, raw_text, fetched_at }`
- Design: one adapter class per source type implementing a shared `SourceAdapter` interface (`fetch_since(timestamp) -> list[RawEvent]`), so adding a new source doesn't touch the rest of the pipeline.
- Filtering: a lightweight keyword/entity pre-filter discards events with no plausible connection to the MVP universe before they reach the (more expensive) extraction step.

## 2. Entity Extraction

**Responsibility:** identify which tracked entities (companies, countries, industries, products, facilities, people, technologies) a raw event mentions, and in what role.

- Input: `RawEvent`
- Output: `ExtractedEntities { entities: list[EntityMention], primary_entities: list[UUID] }` where `EntityMention = { entity_id, matched_text, role, confidence }`
- Approach: hybrid — deterministic alias/ticker matching against the `entities`/`entity_aliases` tables first (cheap, high precision for the closed MVP universe), then an LLM pass (Claude API) for disambiguation and role assignment (`primary` vs `affected` vs `mentioned`) where matching is ambiguous.
- Because the MVP universe is closed and small, this module stays deterministic-first; general NER is deferred.

## 3. Relationship Graph

**Responsibility:** maintain the directed entity graph (supplier/customer/competitor/partner/regulator/depends_on edges) and update edge weights as new evidence arrives.

- Input: `ExtractedEntities` + the event text
- Output: `GraphUpdate { edges: list[RelationshipEdge] }` where `RelationshipEdge = { source_entity_id, target_entity_id, relationship_type, strength_delta, evidence_signal_id }`
- Approach: a seed graph is hand-curated for the MVP universe at Phase 2 (known supplier/customer relationships are public knowledge — e.g. TSMC→NVIDIA, NVIDIA→cloud providers). The pipeline only *reinforces or adds* edges from new evidence; it does not have to bootstrap the graph from zero.
- Persistence: upserts into `relationships` (strength as a decayed running average) and inserts into `relationship_evidence` for traceability.

## 4. Reasoning Engine

**Responsibility:** the causal-inference core. Given an event and the current graph neighborhood of its primary entities, infer first-order effects, second-order effects, and long-term implications — not a summary of the source text.

- Input: `RawEvent`, `ExtractedEntities`, graph neighborhood (N-hop from primary entities), relevant historical signals for the same entities/relationship types
- Output: `CausalAnalysis { what_happened, why_it_matters, first_order_effects: list[Effect], second_order_effects: list[Effect], long_term_implications, historical_context }` where `Effect = { description, affected_entity_ids, mechanism }`
- Approach: structured LLM reasoning (Claude API) with a constrained prompt that forces the model to walk the graph explicitly — "given TSMC→packaging→NVIDIA→GPU supply→cloud providers→AI demand→electricity→utilities, reason about which downstream nodes this event perturbs and how" — rather than open-ended generation. The graph neighborhood is injected into the prompt as structured context, and the output is parsed into the typed `CausalAnalysis` schema (function calling / structured output), not freeform text.
- This module is intentionally swappable: the interface (`event + graph context -> CausalAnalysis`) is stable even if the implementation moves from prompt-engineering to a fine-tuned or hybrid rules+LLM approach later.

## 5. Confidence Engine

**Responsibility:** score how much to trust a given `CausalAnalysis`, using signals the UI can show back to the user (never a black-box number).

- Input: `CausalAnalysis`, `signal_sources` (how many independent sources reported the underlying event), historical signals of the same relationship type/entities
- Output: `ConfidenceResult { score: float, source_count, cross_source_agreement, historical_similarity, factors: dict }`
- Factors combined (weighted, documented in `factors` for UI transparency):
  - **Source count** — more independent corroborating sources raises confidence.
  - **Cross-source agreement** — do sources agree on the core facts, or conflict?
  - **Historical similarity** — has this causal pattern (same relationship type between similar entities) played out before, and how reliably?
  - **Supporting evidence strength** — primary sources (filings, official press releases) weighted above secondary commentary.
- Scores are always shipped with their factor breakdown; the product principle "confidence is a first-class citizen" means the UI never shows a bare percentage without the "why" behind it.

## 6. Report Generator

**Responsibility:** turn `CausalAnalysis` + `ConfidenceResult` into the persisted, human-readable report shown in the product.

- Input: `CausalAnalysis`, `ConfidenceResult`, entity metadata, evidence list
- Output: persisted `reports` row + `confidence_scores` row, linked to the `signals` row
- Approach: primarily a formatting/persistence step — the reasoning already happened in module 4. This module is deliberately "dumb" (template-driven), so report *presentation* can change independently of report *reasoning*.

## Orchestration

A single `PipelineRunner` (invoked by the scheduled worker, or manually via CLI for backfill/reprocessing) drives modules 1→6 in sequence per event, persisting the `signals` row up front (`status=processing`) and updating it to `ready`/`failed` at the end. Failures at any module are caught, logged with the module name and event context, and leave the signal in `failed` status for retry — a bad LLM response never corrupts partial state, since persistence only happens after each module returns its full typed output.

## Why this decomposition

Each module maps to a distinct AI/engineering concern with a different rate of change: source adapters change often (new feeds), extraction logic is mostly stable once the MVP universe is fixed, the graph evolves slowly, reasoning prompts iterate the fastest (this is the product's core differentiator and where most tuning effort goes), and confidence/report generation are the most mechanical. Keeping them as separate modules with typed contracts means the reasoning engine — the part most likely to be rewritten repeatedly — can change without risking regressions in extraction or graph maintenance.
