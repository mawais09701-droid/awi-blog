# Authentication and API Rate Limiting Plan

## Goal

Reduce abuse of authentication, article engagement, and public API endpoints.

## Current state

- There is no rate-limiting middleware.
- Login and registration endpoints are unprotected from repeated requests.
- Comment and like endpoints are also unrestricted.

## Implementation tasks

1. Choose a per-process or shared-store strategy appropriate to deployment scale.
2. Add stricter limits to registration and login.
3. Add moderate limits to comment creation and like/unlike routes.
4. Apply a separate baseline limit to public article and comment reads.
5. Use stable client identity without relying only on spoofable headers.
6. Return the existing `{ success: false, error: ... }` shape for limit responses.
7. Define environment-driven limits and disabled-test behavior.

## Validation

- Excess login attempts are rejected with `429`.
- Limits do not block unrelated users unexpectedly.
- Successful requests preserve existing status codes.
- Health endpoints are not affected unless explicitly limited.

## Acceptance criteria

- Authentication brute-force is substantially constrained.
- Public and engagement abuse is limited.
- Rate-limit configuration is documented and deployable across multiple instances.
