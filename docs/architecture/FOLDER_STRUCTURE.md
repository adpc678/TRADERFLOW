# Folder Structure (Phase 2 Scaffolding Plan)

A monorepo, managed with npm/pnpm workspaces for the JS side and a standard Python package layout for the API. This document is the plan Phase 2 will execute — no code is created yet in Phase 1.

```
traderflow/
├── apps/
│   ├── web/                         # Next.js frontend
│   │   ├── src/
│   │   │   ├── app/                 # App Router pages
│   │   │   │   ├── (dashboard)/
│   │   │   │   │   ├── page.tsx             # Today's Signals
│   │   │   │   │   ├── themes/
│   │   │   │   │   ├── graph/
│   │   │   │   │   ├── search/
│   │   │   │   │   └── watchlists/
│   │   │   │   ├── companies/[slug]/page.tsx
│   │   │   │   ├── signals/[id]/page.tsx
│   │   │   │   ├── sign-in/[[...rest]]/page.tsx
│   │   │   │   ├── sign-up/[[...rest]]/page.tsx
│   │   │   │   ├── layout.tsx
│   │   │   │   └── globals.css
│   │   │   ├── components/
│   │   │   │   ├── ui/               # Reusable primitives (button, card, badge...)
│   │   │   │   ├── signals/          # SignalCard, SignalList, ImpactBadge
│   │   │   │   ├── companies/        # CompanyOverview, CompanyGraph, RiskFactors
│   │   │   │   ├── graph/            # RelationshipGraphView
│   │   │   │   └── layout/           # Sidebar, TopNav
│   │   │   ├── lib/
│   │   │   │   ├── api-client.ts     # Typed fetch wrapper for the FastAPI backend
│   │   │   │   └── utils.ts
│   │   │   ├── types/                # Shared TS types mirroring API schemas
│   │   │   └── hooks/
│   │   ├── public/
│   │   ├── next.config.ts
│   │   ├── tailwind.config.ts
│   │   ├── tsconfig.json
│   │   └── package.json
│   │
│   └── api/                          # FastAPI backend
│       ├── app/
│       │   ├── main.py               # FastAPI app factory
│       │   ├── api/
│       │   │   └── v1/
│       │   │       ├── routes/       # signals.py, companies.py, graph.py, search.py, watchlists.py
│       │   │       └── deps.py       # Auth/session dependencies
│       │   ├── core/
│       │   │   ├── config.py         # Pydantic Settings (env-based)
│       │   │   ├── logging.py
│       │   │   └── errors.py         # Error envelope + exception handlers
│       │   ├── db/
│       │   │   ├── session.py
│       │   │   ├── models/           # SQLAlchemy models, mirrors DATABASE_SCHEMA.md
│       │   │   └── migrations/       # Alembic
│       │   ├── services/             # signals_service.py, companies_service.py, graph_service.py...
│       │   ├── pipeline/
│       │   │   ├── collection/       # Source adapters
│       │   │   ├── extraction/
│       │   │   ├── graph/
│       │   │   ├── reasoning/
│       │   │   ├── confidence/
│       │   │   ├── reports/
│       │   │   └── runner.py         # PipelineRunner orchestrator
│       │   ├── workers/
│       │   │   └── scheduler.py      # Job scheduling (ingestion, batch reasoning)
│       │   └── schemas/              # Pydantic request/response models
│       ├── tests/
│       │   ├── unit/
│       │   └── integration/
│       ├── pyproject.toml
│       └── alembic.ini
│
├── packages/
│   └── shared-types/                 # OpenAPI-generated or hand-authored types shared by web (future: mobile)
│
├── infra/
│   ├── docker-compose.yml            # Local Postgres + Redis for development
│   └── railway.json / render.yaml    # Deployment config
│
├── docs/
│   └── architecture/                 # This directory
│
├── .github/
│   └── workflows/                    # CI: lint, typecheck, test for both apps
├── .env.example
├── .gitignore
└── README.md
```

## Rationale

- **`apps/` + `packages/` monorepo** keeps frontend and backend versioned together (matching API contract changes to UI changes in the same PR) without forcing a shared runtime — the web app is pure TypeScript, the API is pure Python, connected only by the HTTP contract and mirrored types.
- **`pipeline/` as its own top-level concern inside the API app** (not buried in `services/`) reflects that it's the product's core IP, developed and tested independently of request/response handling.
- **`services/` separate from `api/routes/`** enforces the API-layer-is-thin principle from SYSTEM_DESIGN.md — routes stay dumb, logic stays testable without spinning up HTTP.
- **`infra/`** centralizes local dev (docker-compose for Postgres/Redis) and deployment config so environment setup isn't scattered across READMEs.
