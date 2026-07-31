# Tech Decisions

## Frontend: Next.js + TypeScript + Tailwind

- **Why:** App Router gives server components for fast, data-heavy dashboard pages (signals, graph, company profiles) without shipping a large client bundle; TypeScript gives the strong typing the spec requires end-to-end; Tailwind supports the "dense, professional, no flashy animation" Bloomberg-quality look without fighting a heavier design system.
- **Alternative considered:** Remix. Rejected only because Next.js + Vercel is the more common pairing for this stack and the spec names Vercel explicitly.

## Backend: Python + FastAPI

- **Why:** the AI pipeline (entity extraction, reasoning, confidence scoring) is Python-native (LLM SDKs, data/ML tooling), so keeping the API in the same language avoids a cross-language boundary between the web-facing API and the reasoning core. FastAPI gives Pydantic-validated request/response models (matching the "strong typing" requirement on the backend too) and automatic OpenAPI docs for free.
- **Alternative considered:** Node/Express or Nest for the API with a separate Python service for AI. Rejected for MVP: it adds a service boundary and deployment complexity before there's load that requires it. Revisit if the pipeline needs to scale independently of request traffic.

## Database: PostgreSQL

- **Why:** relational integrity fits the domain well (entities, typed relationships, signals, reports are naturally normalized), `jsonb` covers the flexible parts (effect lists, confidence factors) without a second database, and native full-text search (`tsvector`/GIN) covers MVP search requirements without standing up Elasticsearch/Algolia on day one.
- **Alternative considered:** a dedicated graph database (Neo4j) for the relationship graph. Rejected for MVP: the graph is small (dozens of entities, hundreds of edges) and shallow (1–2 hop queries), which Postgres handles fine with recursive CTEs; a separate graph store is unjustified operational overhead until graph queries get deep/complex enough to need it.

## Cache: Redis

- **Why:** cache-aside for hot reads (today's signals, company profiles) and doubles as the job queue backing the ingestion/reasoning workers — one piece of infrastructure serving both needs in the MVP.

## Search: PostgreSQL Full Text Search (initially)

- **Why:** the spec calls for it explicitly, and it avoids operating a second search infrastructure before there's a proven need. Revisit (e.g. move to a dedicated engine) if relevance quality or query complexity outgrows `tsvector`.

## Auth: Clerk

- **Why (over Auth.js):** Clerk provides hosted sign-in/sign-up UI, session management, and JWT verification out of the box, which is less integration work for a small team shipping an MVP than wiring Auth.js's providers/adapters/session handling by hand. It also has first-class Next.js App Router support.
- **Trade-off accepted:** a third-party auth dependency and its cost at scale, versus Auth.js's greater control and no vendor lock-in. Acceptable for MVP speed; revisit if auth costs or control requirements change.

## Deployment: Vercel + Railway/Render + Neon/Supabase

- **Why:** Vercel is the natural host for a Next.js app (zero-config, edge-optimized). Railway/Render both support long-running Python services (needed for the scheduled worker, not just request/response) with simple deploy pipelines. Neon/Supabase both give managed Postgres with generous free tiers and branching (useful for preview environments) — either is acceptable; final pick happens in Phase 8 based on the account/billing situation at deploy time.

## Cross-cutting: Configuration & Secrets

- All configuration is environment-variable driven, loaded through a single typed settings object per app (`app/core/config.py` on the backend via Pydantic `BaseSettings`; a validated `env.ts` on the frontend). No secrets committed to the repo; `.env.example` documents every required variable with a placeholder.

## Cross-cutting: Logging & Error Handling

- Structured JSON logs (not print statements) from both the API and workers, with a request/job correlation ID. A single error-envelope shape (`{error: {code, message, details}}`) is returned from every failure path in the API, established once in `app/core/errors.py` rather than ad hoc per route.

## Cross-cutting: Testing

- Backend: `pytest`, unit tests per service and per pipeline module (each has a typed interface, so tests supply fixtures and assert on the typed output — no mocking the whole pipeline to test one module), integration tests for API routes against a test database.
- Frontend: component tests for reusable UI (`components/ui`) and key data components (SignalCard, CompanyGraph); Playwright (already available in this environment) for a small set of end-to-end smoke flows (load dashboard, open a signal, view a company page) once the frontend exists.
