# Comment Pagination Plan

## Goal

Return article comments incrementally while retaining oldest-first behavior.

## Current state

- `GET /api/v1/articles/:slug/comments` returns all comments for a published article.
- Comments are ordered by `createdAt` ascending.

## Implementation tasks

1. Choose offset or cursor pagination.
2. Add validated query parameters and limits.
3. Preserve oldest-first or explicitly document the selected order.
4. Include pagination metadata.
5. Preserve public visibility rules for unpublished articles.

## Validation

- Multiple pages do not duplicate comments.
- Invalid pagination values are rejected.
- Maximum page size is enforced.
- Comment creation and deletion remain unaffected.

## Acceptance criteria

- Large comment lists are returned incrementally.
- Public comment listing remains published-only.
