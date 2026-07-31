# System Design

## High-Level Architecture

```mermaid
flowchart TB
    subgraph Client
        WEB["Next.js Web App\n(TypeScript, Tailwind)"]
    end

    subgraph Edge
        CLERK["Clerk\n(Auth)"]
    end

    subgraph Backend["FastAPI Backend (Railway/Render)"]
        API["REST API Layer"]
        SVC["Service Layer\n(signals, companies, graph, search, watchlists)"]
        PIPE["AI Pipeline\n(collection, extraction, graph, reasoning,\nconfidence, report generation)"]
        JOBS["Scheduled Jobs / Workers\n(ingestion, batch reasoning)"]
    end

    subgraph Data
        PG[("PostgreSQL\n(Neon/Supabase)")]
        REDIS[("Redis\n(cache, rate limit, job queue)")]
    end

    subgraph External["External Sources"]
        NEWS["News / Filings / Press Release APIs"]
        LLM["LLM Provider\n(Claude API)"]
    end

    WEB -- HTTPS/JSON --> API
    WEB -- session/JWT --> CLERK
    API -- verify session --> CLERK
    API --> SVC
    SVC --> PG
    SVC --> REDIS
    SVC --> PIPE
    PIPE --> LLM
    JOBS --> NEWS
    JOBS --> PIPE
    PIPE --> PG
    JOBS -- schedule/queue --> REDIS
```

## Components

### 1. Web App (Next.js)
Server-rendered dashboard, company pages, relationship graph visualization, search, watchlists. Talks to the backend exclusively over a typed REST client. Clerk handles session/auth on the edge; the app forwards the session token to the API.

### 2. API Layer (FastAPI)
Stateless HTTP layer. Responsibilities: request validation (Pydantic), auth verification (Clerk JWT), routing to the service layer, response shaping. No business logic lives here — see [API_DESIGN.md](API_DESIGN.md).

### 3. Service Layer
Business logic: fetching signals, assembling company profiles, querying the relationship graph, running search, managing watchlists. Talks to PostgreSQL (via an ORM) and Redis (cache-aside). This is the layer unit tests target.

### 4. AI Pipeline
The causal reasoning core, decomposed into independent modules (data collection → entity extraction → relationship graph → reasoning engine → confidence engine → report generator). Each module is a Python package with a typed interface, runnable standalone or as part of the scheduled pipeline. See [AI_PIPELINE.md](AI_PIPELINE.md).

### 5. Scheduled Jobs / Workers
Periodic ingestion (poll sources → normalize → hand to pipeline) and batch reasoning runs. Backed by a job queue (Redis-based, e.g. RQ or Celery+Redis) so ingestion/reasoning don't block API request latency. Runs on the same backend service in the MVP (separate worker process), split into a dedicated service later if load requires it.

### 6. PostgreSQL
System of record: entities, events/signals, relationships (graph edges), reports, evidence, confidence scores, users' watchlists. Also the MVP search index (Full Text Search via `tsvector`).

### 7. Redis
Cache-aside for hot reads (today's signals, company profiles, graph queries) and the job queue backing scheduled workers. Not a system of record — always rebuildable from PostgreSQL.

## Key Request Flows

### A. "Today's Signals" dashboard load
1. Browser requests `/api/signals/today` with session token.
2. API verifies the Clerk session, calls the service layer.
3. Service checks Redis for a cached, pre-ranked signal list; on miss, queries PostgreSQL (signals joined with confidence scores, ranked by impact), populates cache with a short TTL.
4. API returns a paginated list of signal summaries (report bodies are lazy-loaded per signal).

### B. Signal ingestion → report (background)
1. A scheduled worker polls configured sources for new events in-scope entities.
2. New raw events are persisted, then handed to the AI pipeline: entity extraction → relationship graph update → reasoning engine → confidence engine → report generator.
3. The generated report, its confidence score, and evidence links are persisted to PostgreSQL.
4. Relevant caches (today's signals, affected company profiles) are invalidated.

### C. Company page load
1. Browser requests `/api/companies/{slug}`.
2. Service assembles: company overview, latest signals (from the signals table filtered by entity), graph neighborhood (suppliers/customers via relationship edges), historical timeline. Cached per-company with a moderate TTL, invalidated on new signals for that entity.

## Cross-Cutting Concerns

- **Configuration:** all services read from environment variables via a typed settings module (see TECH_DECISIONS.md); no secrets in code.
- **Logging:** structured JSON logs from the API and workers, correlation ID per request, shipped to the platform's log aggregation (Railway/Render logs to start).
- **Error handling:** API returns a consistent error envelope (`{error: {code, message, details}}`); pipeline modules raise typed exceptions caught at the job-runner boundary and recorded, never silently dropped.
- **Testing:** service layer and each AI pipeline module are unit-testable in isolation via their typed interfaces; API routes get integration tests against a test database.
