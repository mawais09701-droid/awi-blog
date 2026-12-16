# Email Verification Plan

## Goal

Verify newly registered user email addresses and support re-sending verification messages.

## Scope

Requires an email provider and mail delivery configuration.

## Implementation tasks

1. Add verification state and token fields or a separate verification model.
2. Generate short-lived, single-use verification tokens.
3. Add a public verification endpoint.
4. Add an authenticated or public resend endpoint.
5. Integrate mail delivery after registration.
6. Define whether unverified users can log in or engage.
7. Ensure sensitive tokens are never returned in API responses.

## Validation

- Registration creates a verification state.
- Verification succeeds once and rejects replay.
- Expired verification tokens are rejected.
- Token values are absent from logs and responses.

## Acceptance criteria

- Email ownership can be verified securely.
- Verification behavior is documented and consistent across login and resend flows.
