# Refresh Token and Revocation Plan

## Goal

Support longer-lived sessions with refresh tokens and server-side revocation.

## Current state

- JWTs are issued directly at registration and login.
- There is no refresh-token model or revocation mechanism.
- Tokens are stateless and expire according to `JWT_EXPIRES_IN`.

## Implementation tasks

1. Decide whether refresh tokens are stored hashed in the database.
2. Add refresh and logout endpoints.
3. Add short-lived access-token and longer-lived refresh-token lifetimes.
4. Add token family or session records for revocation.
5. Implement reuse detection and logout-all behavior.
6. Preserve role lookup for author authorization.
7. Document cookie versus bearer transport before choosing storage.

## Validation

- A valid refresh token issues a new access token.
- Revoked or reused refresh tokens are rejected.
- Logout removes the active session.
- Password hashes and raw refresh tokens are never returned.

## Acceptance criteria

- Sessions can be renewed safely.
- Logout and revocation have defined server-side effects.
