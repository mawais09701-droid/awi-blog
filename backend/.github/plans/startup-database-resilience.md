# Startup and Database Resilience Plan

## Goal

Make startup failures, database outages, and graceful shutdown behavior reliable in production.

## Current state

- `src/server.js` validates configuration before starting.
- Prisma is disconnected after HTTP shutdown begins.
- Shutdown does not currently handle forced timeout or non-graceful database disconnect failures.
- No startup database readiness retry policy exists.

## Implementation tasks

1. Separate configuration validation from server startup.
2. Handle startup exceptions consistently and without stack-trace exposure.
3. Add a bounded database readiness check or retry policy.
4. Improve shutdown sequencing for HTTP server and Prisma.
5. Add a shutdown timeout so stuck connections do not keep the process alive indefinitely.
6. Log lifecycle failures without secrets.

## Validation

- Invalid configuration exits without starting the listener.
- Database outage behavior is deterministic during startup and requests.
- SIGTERM and SIGINT disconnect Prisma after HTTP shutdown.
- Stuck shutdown cannot remain active indefinitely.

## Acceptance criteria

- Container restart and hosting behavior is predictable.
- Database resources are released during shutdown.
- Startup and shutdown failures are observable.
