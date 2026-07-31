# API Design (FastAPI)

Base URL: `/api/v1`. JSON in/out. Auth via Clerk-issued JWT in `Authorization: Bearer <token>`; endpoints marked **public** work without a token (read-only, rate-limited), all others require a valid session.

## Conventions

- **Pagination:** cursor-based via `?cursor=<opaque>&limit=<n>` (default `limit=20`, max `100`). Response includes `next_cursor` (nullable).
- **Errors:** consistent envelope —
  ```json
  { "error": { "code": "NOT_FOUND", "message": "Signal not found", "details": null } }
  ```
  HTTP status matches the error semantics (400/401/403/404/422/500).
- **Versioning:** path-based (`/api/v1`), additive changes preferred over breaking ones.
- **Response envelope for lists:**
  ```json
  { "data": [ ... ], "next_cursor": "abc123" }
  ```

## Signals

| Method | Path | Description | Auth |
|---|---|---|---|
| GET | `/signals/today` | Today's highest-impact signals, ranked | public |
| GET | `/signals` | Browse/filter signals (`?theme=`, `?entity=`, `?impact=`, `?from=`, `?to=`) | public |
| GET | `/signals/{id}` | Full signal detail: report, confidence, evidence, related entities | public |
| GET | `/signals/{id}/report` | Report body only (lazy-loaded) | public |
| GET | `/signals/{id}/confidence` | Confidence score breakdown | public |

## Companies

| Method | Path | Description | Auth |
|---|---|---|---|
| GET | `/companies` | List tracked companies (MVP universe) | public |
| GET | `/companies/{slug}` | Company profile: overview, latest signals, graph neighborhood, timeline, risk factors, outlook | public |
| GET | `/companies/{slug}/signals` | Paginated signal history for a company | public |
| GET | `/companies/{slug}/graph` | Suppliers/customers/related entities (1–2 hop neighborhood) | public |
| GET | `/companies/{slug}/timeline` | Historical event timeline | public |

## Relationship Graph

| Method | Path | Description | Auth |
|---|---|---|---|
| GET | `/graph` | Full or filtered graph (`?entity=`, `?theme=`, `?depth=`) for visualization | public |
| GET | `/graph/entities/{id}/neighbors` | Direct neighbors of one entity | public |

## Themes / Sector Impact

| Method | Path | Description | Auth |
|---|---|---|---|
| GET | `/themes` | List themes (Data Centers, Power, GPU Supply Chain, ...) | public |
| GET | `/themes/{slug}` | Theme detail: trending signals, sector impact summary | public |

## Search

| Method | Path | Description | Auth |
|---|---|---|---|
| GET | `/search?q=` | Full-text search across signals, reports, entities | public |

## Watchlists (authenticated)

| Method | Path | Description | Auth |
|---|---|---|---|
| GET | `/watchlists` | Current user's watchlists | required |
| POST | `/watchlists` | Create a watchlist `{name}` | required |
| POST | `/watchlists/{id}/entities` | Add entity `{entity_id}` | required |
| DELETE | `/watchlists/{id}/entities/{entity_id}` | Remove entity | required |
| DELETE | `/watchlists/{id}` | Delete watchlist | required |

## Internal / Pipeline (not exposed to the frontend; used by workers or admin tooling)

| Method | Path | Description | Auth |
|---|---|---|---|
| POST | `/internal/ingest` | Trigger ingestion of a raw source (worker-only, service-to-service auth) | internal |
| POST | `/internal/signals/{id}/reprocess` | Re-run the AI pipeline for a signal | internal |

## Example: `GET /signals/{id}`

```json
{
  "data": {
    "id": "b3f1...",
    "headline": "TSMC expands advanced packaging capacity",
    "impact_level": "high",
    "event_time": "2026-07-29T00:00:00Z",
    "entities": [
      { "id": "...", "slug": "tsmc", "name": "TSMC", "role": "primary" },
      { "id": "...", "slug": "nvidia", "name": "NVIDIA", "role": "affected" }
    ],
    "report": {
      "what_happened": "...",
      "why_it_matters": "...",
      "first_order_effects": [
        { "description": "Increased CoWoS capacity reduces GPU packaging bottleneck", "affected_entity_ids": ["..."] }
      ],
      "second_order_effects": [
        { "description": "Cloud providers can accelerate AI capacity rollout", "affected_entity_ids": ["..."] }
      ],
      "long_term_implications": "...",
      "historical_context": "..."
    },
    "confidence": {
      "score": 0.82,
      "source_count": 6,
      "cross_source_agreement": 0.9,
      "historical_similarity": 0.7,
      "factors": { "notes": "..." }
    },
    "evidence": [
      { "id": "...", "title": "...", "publisher": "...", "url": "...", "published_at": "..." }
    ],
    "related_entities": [ { "id": "...", "slug": "amd", "name": "AMD" } ]
  }
}
```

## Notes

- The API layer is a thin adapter over the service layer (see SYSTEM_DESIGN.md); route handlers validate input with Pydantic models and delegate immediately.
- OpenAPI/Swagger docs are generated automatically by FastAPI at `/docs` and `/openapi.json` — no separate API-doc maintenance burden.
- Rate limiting on public endpoints is enforced via Redis (sliding window per IP), configured in Phase 4.
