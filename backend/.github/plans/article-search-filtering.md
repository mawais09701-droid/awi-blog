# Article Search and Filtering Plan

## Goal

Allow clients to search and filter published articles.

## Scope

Possible filters include title/content search, author, date range, and sorting. The exact product contract must be confirmed before implementation.

## Implementation tasks

1. Define supported query parameters and allowlist.
2. Add validated search and filter chains.
3. Implement Prisma queries that preserve published-only visibility.
4. Decide database and application indexing requirements.
5. Integrate with pagination and sorting.
6. Keep hidden drafts inaccessible.

## Validation

- Searches match the documented fields.
- Invalid filters and dates are rejected.
- Filtered and unfiltered results preserve response shapes.
- Draft articles never appear in public search results.

## Acceptance criteria

- Supported searches and filters are documented.
- Published article results remain authorized and deterministic.
