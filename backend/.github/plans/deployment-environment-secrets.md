# Deployment Environment and Secrets Plan

## Goal

Configure production environment variables and secrets securely for the backend and Prisma migrations.

## Current state

- `.env.example` documents local setup values.
- Environment validation requires `DATABASE_URL` and `JWT_SECRET`.
- `PORT` defaults to `3000`.
- `JWT_EXPIRES_IN` defaults to `1d`.
- Author seed variables are separate from application runtime variables.

## Implementation tasks

1. Create a deployment-specific environment checklist.
2. Provision a production PostgreSQL database and secure connection string.
3. Generate a strong random `JWT_SECRET` and store it in a secret manager.
4. Set `JWT_EXPIRES_IN` appropriately for the application.
5. Set author seed credentials and rotate them after initial provisioning.
6. Configure frontend origin variables if CORS is environment-driven.
7. Confirm migrations and seed commands run with only required deployment permissions.

## Validation

- Start the server with production variables and no `.env` file.
- Confirm missing required variables fail clearly.
- Confirm migrations complete against the target database.
- Confirm the real secret values are absent from logs and source control.

## Acceptance criteria

- No real credentials exist in source control.
- Production configuration is supplied only through approved deployment mechanisms.
- Server startup and database setup succeed with valid environment values.
