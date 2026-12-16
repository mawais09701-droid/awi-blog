# Frontend CORS Configuration Plan

## Goal

Allow approved frontend origins to call the versioned API while denying unrelated browser origins.

## Current state

- The Express app has no CORS configuration.
- [src/app.js](/home/mawais09701/repos/awi-blog/backend/src/app.js) only parses JSON and mounts routes.
- No CORS dependency is currently installed.

## Implementation tasks

1. Define an environment allowlist for frontend origins.
2. Add centralized CORS middleware before route registration.
3. Allow only required HTTP methods and headers.
4. Allow `Authorization` for bearer-token requests.
5. Handle browser preflight requests.
6. Fail closed for origins that are not allowlisted.
7. Document separate development and production origin values.

## Validation

- Browser request from an allowlisted origin succeeds.
- Request from a disallowed origin is rejected or receives no CORS access.
- `OPTIONS` preflight succeeds for allowed routes.
- Bearer authentication remains functional.

## Acceptance criteria

- The configured frontend origin can call the API.
- No wildcard origin is used in production.
- CORS behavior is environment-driven and centralized.
