# Overview

## Problem

News and financial data platforms report **what happened**. Almost none of them explain **why it matters** — the causal chain from an event to its downstream consequences. Reading ten headlines about "TSMC expands advanced packaging capacity" does not tell an analyst what that means for NVIDIA's GPU supply, for cloud providers' AI capacity, or for electricity demand at the utility level eighteen months out.

## Product Thesis

Reality Intelligence Engine turns raw events into **causal intelligence reports**. Every signal surfaced to a user answers:

1. What happened?
2. Why does it matter?
3. Who is affected (companies, sectors, entities)?
4. What are the first-order effects?
5. What are the second-order effects?
6. What are the long-term implications?
7. How confident is the system in this reasoning, and why?
8. What evidence supports it?
9. What related companies/entities are implicated?
10. What historical precedent exists?

This is a reasoning product, not a summarization product. The differentiator is the causal chain, not the prose.

## MVP Scope: AI Infrastructure Intelligence

The MVP tracks a fixed, closed universe of entities. This keeps entity extraction, the relationship graph, and reasoning tractable without a general-purpose NER/knowledge-graph system.

**Companies:** NVIDIA, AMD, TSMC, Broadcom, Microsoft, Google, Amazon, Meta, Oracle, OpenAI, xAI, CoreWeave

**Themes/Sectors:** Data centers, power infrastructure, GPU supply chain, semiconductor manufacturing, cloud infrastructure

**Explicit non-goals for MVP:**
- No general news aggregation outside the above scope
- No multi-industry expansion (finance, healthcare, geopolitics, etc.)
- No real-time streaming ingestion (batch/near-real-time is sufficient)
- No user-generated content / social features
- No mobile app (responsive web only)

## The Pipeline

```
Raw Events → AI Processing → Entity Extraction → Relationship Detection
  → Cause-and-Effect Reasoning → Impact Analysis → Confidence Score
  → Human-readable Intelligence Report
```

Each arrow is a module boundary (see [AI_PIPELINE.md](AI_PIPELINE.md)). Each module has a typed input/output contract so it can be developed, tested, and swapped independently — e.g., the reasoning engine can move from a rules+LLM hybrid to a fine-tuned model without touching entity extraction or the API layer.

## Design Principles

- **Reasoning over summarization.** Every report must contain an explicit causal chain, not just a rewritten headline.
- **Confidence is a first-class citizen.** Every claim ships with a confidence score and the factors behind it — never presented as certainty.
- **Closed universe, deep reasoning.** MVP trades breadth for depth: a small, well-modeled entity graph beats broad, shallow coverage.
- **Explainability.** Every report links back to its source evidence and shows which entities/relationships produced the inference.
- **Institutional-grade UX.** Dark mode first, dense information, no decorative animation — the product should feel like a terminal, not a blog.
