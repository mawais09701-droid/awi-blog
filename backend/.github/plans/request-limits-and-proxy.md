# Request Limits and Proxy Configuration Plan

## Goal

Prevent oversized requests and configure proxy behavior safely.

## Current state

- Express uses `express.json()` with framework defaults.
- No upload or large-request exception policy exists.
- Trust proxy configuration is unset.

## Implementation tasks

1. Set an application-specific maximum JSON body size.
2. Configure trusted proxy addresses or enable a narrow proxy mode.
3. Verify that IP-derived middleware will not trust arbitrary forwarded headers.
4. Ensure malformed or oversized JSON receives the standard JSON error shape.
5. Set stricter limits on authentication routes if appropriate.

## Validation

- Oversized bodies are rejected.
- Malformed JSON remains a controlled `400` or existing framework error response.
- The application sees the correct client address behind approved proxies.

## Acceptance criteria

- Requests cannot consume excessive JSON memory.
- Proxy trust is explicit.
- Existing validation response conventions remain intact.
