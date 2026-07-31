# Roadmap

Phases are executed strictly in order. Each phase ends with a summary (what was built, why, next steps) and waits for explicit confirmation before the next phase starts.

| Phase | Description | Status |
|---|---|---|
| 1 | Create the complete architecture | ✅ Complete |
| 2 | Initialize the repositories (scaffold `apps/web`, `apps/api`, tooling, CI, docker-compose) | ⬜ Not started |
| 3 | Implement authentication (Clerk integration, protected routes) | ⬜ Not started |
| 4 | Implement backend API (routes, services, database models/migrations) | ⬜ Not started |
| 5 | Create frontend dashboard (Today's Signals, company pages, graph, search, watchlists UI) | ⬜ Not started |
| 6 | Connect frontend and backend (typed API client, data fetching, error/loading states) | ⬜ Not started |
| 7 | Implement AI reasoning pipeline (collection, extraction, graph, reasoning, confidence, reports — real implementation) | ⬜ Not started |
| 8 | Deploy everything (Vercel, Railway/Render, Neon/Supabase, environment config) | ⬜ Not started |

## Phase 1 Summary

**Built:** Full architecture documentation set — system design and component diagram, PostgreSQL schema (ERD + table-by-table design), FastAPI REST surface, the six-module AI pipeline design with typed contracts, the monorepo folder structure to be scaffolded in Phase 2, and the rationale behind every stack choice.

**Why this shape:** the spec's own phase list separates "architecture" from "initialize the repositories" — this phase intentionally produced no application code, only the design that Phase 2's scaffolding and Phase 4/5/7's implementation will follow. Keeping design and scaffolding separate means structural decisions (schema, module boundaries, API surface) get reviewed before any code commits to them.

**Next steps (Phase 2):** scaffold `apps/web` (Next.js + TypeScript + Tailwind, empty routes matching FOLDER_STRUCTURE.md) and `apps/api` (FastAPI app skeleton, Pydantic settings, SQLAlchemy models matching DATABASE_SCHEMA.md, Alembic wired up), add `infra/docker-compose.yml` for local Postgres + Redis, add `.env.example`, and set up CI (lint/typecheck/test) for both apps. No business logic yet — just a running skeleton.

**Waiting for confirmation to proceed to Phase 2.**
