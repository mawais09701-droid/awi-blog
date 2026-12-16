# Deployment Documentation and Container Plan

## Goal

Provide reproducible local and hosted deployment instructions.

## Current state

- npm scripts support development, testing, Prisma generation, migration, status, and seeding.
- No Dockerfile or compose configuration exists.
- Deployment instructions are not centralized.

## Implementation tasks

1. Document database provisioning and migration order.
2. Document author seeding and secret rotation.
3. Document CORS, health probes, and production environment variables.
4. Decide whether Docker is required.
5. If Docker is adopted, add a production image and non-root runtime setup.
6. Add optional Compose configuration for local PostgreSQL and the backend.
7. Verify migrations run in a deployment-safe order.

## Validation

- A clean environment can follow setup instructions.
- Migration and seed commands execute in the documented order.
- Docker or hosting entry points use `npm start`.
- Health endpoints are mapped to container probes.

## Acceptance criteria

- Deployment and rollback steps are documented.
- Required infrastructure and environment variables are explicit.
