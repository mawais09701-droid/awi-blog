# Health and Readiness Endpoint Plan

## Goal

Expose lightweight operational endpoints for liveness and readiness checks.

## Current state

- The server starts on `PORT`.
- No health or readiness route exists.
- Prisma is the only external runtime dependency.

## Implementation tasks

1. Add `GET /health/live` for process liveness.
2. Add `GET /health/ready` for readiness, including a database connectivity check.
3. Mount both routes outside API feature routes.
4. Return no internal database details in responses.
5. Choose separate HTTP behavior for healthy and unavailable services.
6. Document deployment probe paths and expected status codes.

## Validation

- Liveness returns `200` while the process is running.
- Readiness returns success when the database is reachable.
- Readiness returns a failure status when Prisma connectivity is unavailable.
- Unknown routes remain unchanged.

## Acceptance criteria

- Hosting infrastructure can check liveness and readiness.
- Database failures are observable without exposing credentials or stack traces.
