# Password Change and Reset Plan

## Goal

Provide secure password change and account recovery capabilities.

## Scope

Includes authenticated password changes and, separately, password reset delivery. Email delivery is not currently configured.

## Implementation tasks

1. Add an authenticated password-change endpoint.
2. Verify the current password before changing it.
3. Validate new passwords consistently.
4. Hash new passwords with bcrypt cost 12.
5. Define password-reset requirements and reset-token storage.
6. Use short-lived, single-use reset tokens if reset is implemented.
7. Never expose whether an email account exists.
8. Confirm existing login tokens are invalidated or remain valid according to product policy.

## Validation

- Wrong current password is rejected.
- Strongly valid replacement passwords work.
- Password hashes are never returned or logged.
- Reset links cannot be reused.

## Acceptance criteria

- Users can change passwords securely.
- Password reset, if enabled, is single-use and time-bounded.
