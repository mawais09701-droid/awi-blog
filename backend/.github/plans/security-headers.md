# Security Headers Plan

## Goal

Add baseline HTTP security headers and safe proxy behavior.

## Current state

- No security-header middleware is installed or configured.
- Express is started directly and has no explicit proxy or header policy.

## Implementation tasks

1. Evaluate and add a minimal security-header layer.
2. Configure framework version disclosure behavior.
3. Configure a suitable content-security policy only if the API serves browser content directly.
4. Add HSTS policy for HTTPS deployments.
5. Disable caching for sensitive authentication and profile responses if appropriate.
6. Configure trusted proxy behavior only for known deployment proxies.

## Validation

- Required security headers are present on API responses.
- HTTP-only deployments do not receive an invalid HSTS assumption.
- Proxy-derived client identity is not trusted unless the proxy list is explicit.
- Existing JSON behavior remains unchanged.

## Acceptance criteria

- A documented baseline security policy is applied.
- The API does not advertise unnecessary implementation details.
- Proxy trust and HTTPS behavior are deployment-safe.
