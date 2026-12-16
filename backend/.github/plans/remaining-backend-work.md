# Remaining Backend Work Plan

## Goal

Complete the remaining backend capabilities that are not yet implemented or
fully validated, with the highest-priority production and database work first.
Keep frontend implementation outside this repository.

## Current state

The implemented backend currently provides:

- User registration and login with bcrypt password hashing and JWT bearer auth
- Authenticated profile and password-change routes
- Author-only article create, update, and delete routes
- Public published-article listing and reading
- Author-only draft access
- Public comment listing
- Authenticated comment creation and owner-only deletion
- Authenticated idempotent likes and unlike operations
- Request validation, centralized errors, CORS, security headers, rate limiting,
  structured request logs, health endpoints, graceful shutdown, Docker, and
  OpenAPI documentation
- The Prisma schema and migrations for users, articles, comments, and likes
- Mocked Node.js integration tests for the implemented API behavior

The main remaining gaps are operational database setup, real PostgreSQL test
coverage, account security features, administrative controls, media storage,
and audit logging.

## Priority 1: Production database startup

### Docker Compose

Update [docker-compose.yml](../../docker-compose.yml) so a fresh local
deployment:

1. Waits for PostgreSQL to be healthy.
2. Applies Prisma migrations to the database.
3. Optionally seeds the author account using controlled environment variables.
4. Starts the API only after migration and seed setup succeed.

Use migration and seed commands only after confirming they do not expose real
credentials in logs or source control.

### Deployment documentation

Update [README.md](../../README.md) with:

- Required production environment variables
- Migration and seed commands
- Database backup and restore expectations
- Container restart behavior
- Reverse proxy and trusted-proxy configuration
- Production CORS and JWT secret configuration
- A secret-rotation checklist

### Acceptance criteria

- A fresh database can be brought up with migrations automatically applied.
- The author account can be seeded through environment configuration.
- Normal API traffic starts only after database setup succeeds.
- No real credentials are committed or included in logs.

## Priority 2: Real PostgreSQL integration tests

Add a dedicated PostgreSQL test configuration and focused Prisma integration
suite.

The test setup must:

1. Use a separate test database.
2. Apply migrations or reset the test schema before each suite or test run.
3. Clean retained test data after tests.
4. Never mutate the development database.
5. Seed isolated test users and articles.
6. Continue running the existing mocked Node.js tests.

Cover database behavior that is not reliable through mocks:

- Migration application
- Unique email and slug constraints
- Like user/article uniqueness
- Comment and like cascade deletion
- Restricted article deletion when an article is author-owned
- Comment ownership and deletion
- Concurrent or repeated idempotent likes
- Pagination totals and ordering

Document local and CI commands for the real database suite.

### Acceptance criteria

- Critical database behavior passes against PostgreSQL.
- Test database state is isolated and cleaned.
- Existing mocked tests continue to pass.
- CI can provision or access a test database.

## Priority 3: Password reset

Implement account recovery separately from authenticated password changes.
Email delivery is not currently configured, so selecting a provider is a
product/deployment decision.

### Implementation tasks

1. Define reset-token storage and retention.
2. Store only a secure hash or fingerprint of reset tokens.
3. Generate short-lived, cryptographically random, single-use tokens.
4. Add password-reset request and reset endpoints.
5. Use one response shape for existing and unknown email addresses.
6. Hash replacement passwords with bcrypt cost 12.
7. Define whether active JWTs are invalidated after password reset.
8. Prevent reset tokens from appearing in API responses or logs.

### Acceptance criteria

- Reset links are time-bounded and single-use.
- Unknown email addresses do not reveal account existence.
- Reset tokens and password fields are never returned or logged.
- The chosen JWT invalidation behavior is implemented consistently.

## Priority 4: Refresh tokens and logout

Implement longer-lived sessions explicitly instead of extending bearer JWT
lifetime indefinitely.

### Decisions required

- Bearer versus secure cookie transport
- Access-token and refresh-token lifetime
- Database or hashed external storage for refresh token families
- Password-change, role-change, and logout invalidation behavior

### Implementation tasks

1. Add refresh-token and server-side session records.
2. Add refresh and logout endpoints.
3. Keep access tokens short-lived.
4. Store refresh-token digests, never raw refresh tokens.
5. Implement logout and optional logout-all behavior.
6. Detect refresh-token reuse and revoke the affected token family.
7. Preserve server-side role lookup for author authorization.

### Acceptance criteria

- Valid refresh tokens issue a new access token.
- Revoked and reused refresh tokens are rejected.
- Logout removes the active session.
- Refresh-token secrets are never exposed in API responses or logs.

## Priority 5: Email verification

Email verification requires a mail provider and provider credentials.

### Implementation tasks

1. Add verification state and token fields or a separate verification model.
2. Generate short-lived, single-use verification tokens.
3. Add public verification and resend endpoints.
4. Integrate mail delivery after registration.
5. Decide whether unverified users can log in or engage.
6. Never return raw verification tokens in API responses.
7. Document provider configuration and retry behavior.

### Acceptance criteria

- Registration creates a verification state.
- Verification succeeds once and rejects replay or expiry.
- Resend behavior is rate-limited and does not reveal account state.
- Tokens are absent from logs and responses.

## Priority 6: User administration

Public registration must continue creating only standard `USER` accounts.

### Implementation tasks

1. Define a trusted administrative role or separate provisioning mechanism.
2. Add authorized user listing and lookup endpoints if required.
3. Add role assignment and role removal endpoints.
4. Reject role changes from public registration and normal profile updates.
5. Define account enable/disable behavior if account suspension is required.
6. Define how existing articles behave when an author loses author privileges.
7. Add authorization tests for every administration operation.

### Acceptance criteria

- Only authorized users can manage roles or account state.
- Regular users cannot promote themselves or others.
- Existing author content remains safe and behavior is documented.
- Sensitive fields are excluded from administrative responses.

## Priority 7: Article media uploads

Media support requires a storage provider decision before implementation.

### Implementation tasks

1. Choose object storage, local storage, or another provider.
2. Define allowed MIME types and maximum file sizes.
3. Add authenticated author-only upload endpoints.
4. Validate content type and file metadata, not just filenames.
5. Generate unique server-side object keys.
6. Associate media with articles or users.
7. Remove orphaned or article-owned media with the documented lifecycle.
8. Keep storage credentials and private object paths out of API responses.

### Acceptance criteria

- Unsupported and oversized files are rejected before storage.
- Only authors can upload article media.
- Deleting or removing articles applies documented media cleanup.
- Storage credentials are absent from source and logs.

## Priority 8: Audit logging

Add traceable server-side security and content-management events.

Choose database audit records or append-only external logging, then:

1. Define auditable events such as login, logout, role changes, article
   mutations, comment deletion, password changes, seed changes, and reset
   attempts.
2. Record actor ID, target, action, timestamp, and outcome.
3. Never record passwords, bearer tokens, reset tokens, or database URLs.
4. Add access controls for audit records.
5. Define retention, export, and deletion behavior.

### Acceptance criteria

- Security-sensitive actions have traceable audit events.
- Audit records contain no credentials or tokens.
- Audit access is restricted and documented.

## Cross-cutting follow-ups

- Add direct integration tests for `/api/v1/users/me/password`.
- Verify CORS behavior across allowed origins and OPTIONS preflight requests,
  including origin-free and disallowed-origin cases.
- Verify the OpenAPI document includes any newly implemented routes and error
  responses.
- Ensure generated documents and tests reject unsupported request fields.
- Review dependency updates and run a clean install/build before release.
- Add deployment health probe configuration using `/health/live` and
  `/health/ready`.

## Recommended implementation sequence

1. Docker Compose migration and seed startup
2. Real PostgreSQL integration tests
3. Password reset
4. Refresh tokens and logout
5. Email verification
6. User administration
7. Article media
8. Audit logging

The first two items provide the safest foundation for the remaining features
and should be completed before adding more account or content workflows.
