# Article Pagination Plan

## Goal

Support scalable article listing with deterministic pagination.

## Current state

- `GET /api/v1/articles` returns every published article.
- Articles are sorted by `createdAt` descending.
- Optional authentication can personalize like state.

## Implementation tasks

1. Choose offset pagination or cursor pagination.
2. Add validated query parameters with explicit defaults and limits.
3. Preserve newest-first ordering and a stable secondary sort.
4. Include pagination metadata in the existing success data shape.
5. Preserve personalized like fields for authenticated requests.
6. Keep unpublished articles excluded.

## Validation

- Pagination returns stable, non-duplicating pages.
- Invalid limits and offsets are rejected.
- Maximum page size is enforced.
- Public and authenticated listings use the same pagination rules.

## Acceptance criteria

- Large article collections are returned incrementally.
- Results remain deterministic.
