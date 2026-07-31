# Database Schema (PostgreSQL)

This is the Phase 1 schema design. Actual migrations are created in Phase 2/4 using a migration tool (Alembic). Types are indicative; exact `NOT NULL`/constraints will be finalized at implementation time.

## Entity-Relationship Diagram

```mermaid
erDiagram
    ENTITIES ||--o{ ENTITY_ALIASES : has
    ENTITIES ||--o{ SIGNAL_ENTITIES : "referenced by"
    SIGNALS ||--o{ SIGNAL_ENTITIES : involves
    SIGNALS ||--o{ SIGNAL_SOURCES : "cites evidence"
    SOURCES ||--o{ SIGNAL_SOURCES : provides
    SIGNALS ||--|| REPORTS : generates
    SIGNALS ||--|| CONFIDENCE_SCORES : scored_by
    ENTITIES ||--o{ RELATIONSHIPS : "source of"
    ENTITIES ||--o{ RELATIONSHIPS : "target of"
    SIGNALS ||--o{ RELATIONSHIP_EVIDENCE : supports
    RELATIONSHIPS ||--o{ RELATIONSHIP_EVIDENCE : "evidenced by"
    THEMES ||--o{ SIGNAL_THEMES : tags
    SIGNALS ||--o{ SIGNAL_THEMES : tagged_with
    USERS ||--o{ WATCHLISTS : owns
    WATCHLISTS ||--o{ WATCHLIST_ENTITIES : tracks
    ENTITIES ||--o{ WATCHLIST_ENTITIES : "tracked by"

    ENTITIES {
        uuid id PK
        text slug
        text name
        text type "company|country|industry|product|facility|person|technology"
        jsonb metadata
        timestamptz created_at
    }
    SIGNALS {
        uuid id PK
        text headline
        text summary
        timestamptz event_time
        text impact_level "high|medium|low"
        text status "processing|ready|failed"
        timestamptz created_at
    }
    REPORTS {
        uuid id PK
        uuid signal_id FK
        text what_happened
        text why_it_matters
        jsonb first_order_effects
        jsonb second_order_effects
        text long_term_implications
        text historical_context
        int version
        timestamptz created_at
    }
    CONFIDENCE_SCORES {
        uuid id PK
        uuid signal_id FK
        numeric score "0.00-1.00"
        int source_count
        numeric cross_source_agreement
        numeric historical_similarity
        jsonb factors
        timestamptz created_at
    }
    SOURCES {
        uuid id PK
        text url
        text publisher
        text title
        timestamptz published_at
        text raw_text
    }
    RELATIONSHIPS {
        uuid id PK
        uuid source_entity_id FK
        uuid target_entity_id FK
        text relationship_type "supplier|customer|competitor|partner|regulator|owns"
        numeric strength "0.00-1.00"
        timestamptz created_at
        timestamptz updated_at
    }
    THEMES {
        uuid id PK
        text slug
        text name
    }
    USERS {
        uuid id PK
        text clerk_user_id
        text email
        timestamptz created_at
    }
    WATCHLISTS {
        uuid id PK
        uuid user_id FK
        text name
        timestamptz created_at
    }
```

## Tables

### `entities`
The closed universe of tracked companies, sectors, technologies, facilities, people, countries, products for the MVP. Seeded at Phase 2 with the fixed MVP list; extensible later without schema changes.

- `id` uuid PK
- `slug` text unique — e.g. `nvidia`
- `name` text
- `type` text — enum: `company`, `country`, `industry`, `product`, `facility`, `person`, `technology`
- `metadata` jsonb — free-form (ticker, HQ, sector, website)
- `created_at`, `updated_at` timestamptz

### `entity_aliases`
Alternate names/tickers used during entity extraction matching (e.g. "Nvidia Corp", "NVDA" → `nvidia`).

- `id` uuid PK
- `entity_id` uuid FK → entities
- `alias` text

### `signals`
A single tracked event/intelligence signal — the core unit surfaced on the dashboard.

- `id` uuid PK
- `headline` text
- `summary` text — short, for list views
- `event_time` timestamptz — when the underlying event occurred
- `impact_level` text — `high` | `medium` | `low`, derived from confidence + entity centrality
- `status` text — `processing` | `ready` | `failed` (pipeline state)
- `created_at`, `updated_at` timestamptz

### `signal_entities`
Many-to-many: which entities a signal involves, and in what role.

- `signal_id` uuid FK
- `entity_id` uuid FK
- `role` text — `primary` | `affected` | `mentioned`
- PK (`signal_id`, `entity_id`)

### `signal_sources`
Many-to-many: which raw sources back a signal (used for cross-source agreement in confidence scoring).

- `signal_id` uuid FK
- `source_id` uuid FK

### `sources`
Raw ingested evidence (article, filing, press release).

- `id` uuid PK
- `url` text
- `publisher` text
- `title` text
- `published_at` timestamptz
- `raw_text` text
- `fetched_at` timestamptz

### `reports`
The generated intelligence report body for a signal (1:1, versioned so regeneration doesn't destroy history).

- `id` uuid PK
- `signal_id` uuid FK
- `what_happened` text
- `why_it_matters` text
- `first_order_effects` jsonb — array of `{description, affected_entity_ids}`
- `second_order_effects` jsonb — same shape
- `long_term_implications` text
- `historical_context` text
- `version` int
- `created_at` timestamptz

### `confidence_scores`
1:1 with signal (latest version). Stores the score and the inputs that produced it, for transparency in the UI.

- `id` uuid PK
- `signal_id` uuid FK
- `score` numeric(3,2) — 0.00–1.00
- `source_count` int
- `cross_source_agreement` numeric(3,2)
- `historical_similarity` numeric(3,2)
- `factors` jsonb — free-form breakdown shown in the UI ("why this score")
- `created_at` timestamptz

### `relationships`
Directed edges in the entity relationship graph (e.g. TSMC —supplier→ NVIDIA).

- `id` uuid PK
- `source_entity_id` uuid FK
- `target_entity_id` uuid FK
- `relationship_type` text — `supplier` | `customer` | `competitor` | `partner` | `regulator` | `owns` | `depends_on`
- `strength` numeric(3,2) — confidence/weight of the edge, updated as evidence accumulates
- `created_at`, `updated_at` timestamptz
- unique (`source_entity_id`, `target_entity_id`, `relationship_type`)

### `relationship_evidence`
Which signals support/created a given relationship edge (traceability for the graph).

- `relationship_id` uuid FK
- `signal_id` uuid FK
- PK (`relationship_id`, `signal_id`)

### `themes`
Sector/theme tags (Data Centers, Power Infrastructure, GPU Supply Chain, Semiconductor Manufacturing, Cloud Infrastructure).

- `id` uuid PK
- `slug` text unique
- `name` text

### `signal_themes`
Many-to-many: signal ↔ theme tagging, used for "Trending Themes" and "Sector Impact".

- `signal_id` uuid FK
- `theme_id` uuid FK

### `users`
Mirrors Clerk-authenticated users for app-owned data (watchlists). Clerk remains the source of truth for identity; this table stores the app-side foreign key target.

- `id` uuid PK
- `clerk_user_id` text unique
- `email` text
- `created_at` timestamptz

### `watchlists`
User-created watchlists of entities.

- `id` uuid PK
- `user_id` uuid FK
- `name` text
- `created_at` timestamptz

### `watchlist_entities`
- `watchlist_id` uuid FK
- `entity_id` uuid FK
- PK (`watchlist_id`, `entity_id`)

## Indexing & Search

- `signals`: btree on (`impact_level`, `event_time desc`) for the "today's signals" ranked feed; btree on `status` for pipeline queries.
- `entities`: unique index on `slug`.
- `relationships`: btree on (`source_entity_id`), (`target_entity_id`) for graph traversal in both directions.
- Full text search: a generated `tsvector` column on `signals` (headline + summary) and `reports` (body fields), combined via a `search_vector` column with a GIN index, queried through PostgreSQL `to_tsquery`/`websearch_to_tsquery`. This backs the MVP search feature without a separate search service.

## Notes for Phase 2+

- Migrations will be managed with Alembic against this design; this document is the source of truth for the first migration, not a final DDL script.
- `jsonb` fields (`first_order_effects`, `second_order_effects`, `factors`, `metadata`) are intentionally flexible in the MVP; if query patterns demand it later, they can be normalized into their own tables without breaking the API contract (the service layer already returns them as structured objects — see API_DESIGN.md).
