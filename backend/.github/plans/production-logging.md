# Production Logging Plan

## Goal

Add reliable, structured, secret-safe operational logging.

## Current state

- Startup and shutdown messages use `console.log` or `console.info`.
- Seed failures use `console.error`.
- Centralized error handling does not currently log unexpected errors.
- No structured log format or log level configuration exists.

## Implementation tasks

1. Define log levels and environment-dependent output behavior.
2. Add structured request and server lifecycle logging.
3. Log unexpected server and database errors centrally.
4. Add request identifiers for correlating failures.
5. Explicitly redact passwords, JWTs, authorization headers, database URLs, and seed credentials.
6. Avoid exposing internal error stacks to API clients.

## Validation

- Successful and failed requests can be correlated.
- Passwords and bearer tokens do not appear in logs.
- Unexpected errors include enough server-side context for diagnosis.
- Production logs do not include stack traces for validation or authentication failures.

## Acceptance criteria

- Logs are structured and configurable.
- Secret-bearing fields are never written to logs.
- Startup, shutdown, seed, database, and unexpected application failures are observable.
