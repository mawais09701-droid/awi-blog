# Author Account Seeding Plan

## Goal

Ensure one or more author accounts can be created safely on a deployed environment using the existing Prisma seed flow.

## Current state

- `prisma/seed.js` creates or updates an author from `AUTHOR_EMAIL`, `AUTHOR_PASSWORD`, and optional `AUTHOR_NAME`.
- The password is hashed with bcrypt cost 12.
- The account is assigned the `AUTHOR` role.
- The seed is configured in `prisma.config.js`.
- No dependency or schema change is required.

## Implementation tasks

1. Review author seed environment validation and normalize `AUTHOR_EMAIL`.
2. Document which deployment step runs `npm run db:seed`.
3. Ensure the seed can be rerun without creating duplicate accounts.
4. Verify the seed never logs or exposes passwords or password hashes.
5. Verify a deployed author can authenticate and create, update, publish, and delete articles.
6. Decide whether additional authors are created by a trusted administrative process or remain intentionally limited to seed-managed accounts.

## Validation

- Run migrations first, then `npm run db:seed`.
- Login with the seeded account and confirm it receives an `AUTHOR` role.
- Confirm public registration still creates `USER` accounts.
- Re-run the seed and confirm no duplicate account is created.
- Remove or replace placeholder credentials before deployment.

## Acceptance criteria

- The author account exists after deployment setup.
- Re-seeding is safe and idempotent.
- Credentials and hash values remain secret.
- Seeded authors can use all author-only article routes.
