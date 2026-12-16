# User and Admin Management Plan

## Goal

Provide trusted administration for roles and account state.

## Current state

- Public registration always creates `USER` accounts.
- Author privileges are established by trusted seed logic or direct database setup.
- There is no administrative API.

## Implementation tasks

1. Define an administrative role or separate trusted setup mechanism.
2. Add admin-only user listing and lookup endpoints if required.
3. Add role assignment and role removal endpoints.
4. Prevent public registration or normal profile updates from changing roles.
5. Define account enable/disable behavior.
6. Add authorization tests for every admin operation.
7. Define the behavior for users who lose author privileges.

## Validation

- Regular users cannot change roles.
- Only authorized admins can manage users.
- Existing author articles remain safe when roles change.
- Sensitive fields are excluded from all responses.

## Acceptance criteria

- Author privileges are controlled by server-side authorization.
- Administrative actions are audited and restricted.
