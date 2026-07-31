# Reality Intelligence Engine

An AI intelligence platform that explains **why AI-infrastructure events matter** — not just what happened.

Instead of a news feed, users see high-impact signals with causal reasoning: what happened, why it matters, who benefits, who loses, first- and second-order effects, confidence level, and supporting evidence.

## Scope (MVP)

AI Infrastructure Intelligence only — NVIDIA, AMD, TSMC, Broadcom, Microsoft, Google, Amazon, Meta, Oracle, OpenAI, xAI, CoreWeave, data centers, power infrastructure, GPU supply chain, semiconductor manufacturing, cloud infrastructure. No expansion beyond this in the MVP.

## Status

This project is being built in phases. See [docs/architecture/ROADMAP.md](docs/architecture/ROADMAP.md) for the phase plan and current status.

**Current phase: Phase 1 — Architecture (complete). Awaiting confirmation to proceed to Phase 2.**

## Documentation

| Doc | Contents |
|---|---|
| [docs/architecture/OVERVIEW.md](docs/architecture/OVERVIEW.md) | Product concept, pipeline, non-goals |
| [docs/architecture/SYSTEM_DESIGN.md](docs/architecture/SYSTEM_DESIGN.md) | High-level architecture, component diagram, request flows |
| [docs/architecture/DATABASE_SCHEMA.md](docs/architecture/DATABASE_SCHEMA.md) | PostgreSQL schema (ERD + DDL sketch) |
| [docs/architecture/API_DESIGN.md](docs/architecture/API_DESIGN.md) | REST API surface (FastAPI) |
| [docs/architecture/AI_PIPELINE.md](docs/architecture/AI_PIPELINE.md) | Entity extraction, relationship graph, reasoning, confidence, reports |
| [docs/architecture/FOLDER_STRUCTURE.md](docs/architecture/FOLDER_STRUCTURE.md) | Monorepo layout for Phase 2 scaffolding |
| [docs/architecture/TECH_DECISIONS.md](docs/architecture/TECH_DECISIONS.md) | Stack choices and rationale |
| [docs/architecture/ROADMAP.md](docs/architecture/ROADMAP.md) | Phase-by-phase plan and status |

## Tech Stack

- **Frontend:** Next.js, TypeScript, Tailwind CSS, React
- **Backend:** Python, FastAPI
- **Database:** PostgreSQL (Neon or Supabase)
- **Cache:** Redis
- **Search:** PostgreSQL Full Text Search (Phase 1 of search; may move to a dedicated engine later)
- **Auth:** Clerk
- **Deployment:** Vercel (frontend), Railway/Render (backend), Neon/Supabase (database)
