# Real PostgreSQL Integration Tests Plan

## Goal

Add integration coverage against a real test PostgreSQL database in addition to mocked unit-style API tests.

## Current state

- Tests mock the resolved Prisma module with in-memory data structures.
- Database migrations have been applied locally and validate successfully.
- No dedicated test database provisioning or cleanup strategy exists.

## Implementation tasks

1. Define a separate test database configuration.
2. Automate schema reset or migration application for tests.
3. Seed isolated test users and articles.
4. Use the real Prisma adapter in a focused integration suite.
5. Clean database state between tests.
6. Test cascade and unique constraints, including likes and comments.
7. Document local and CI execution commands.

## Validation

- The integration suite passes against PostgreSQL.
- It does not mutate the development database.
- Concurrent or repeated test runs leave no retained test data.
- Existing mocked tests continue to pass.

## Acceptance criteria

- Critical database behavior is verified against PostgreSQL.
- CI can provision or reach an isolated test database.
- Migration and cascade behavior are covered.
