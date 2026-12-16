# Awi Blog API

The backend is a Node.js and Express API backed by PostgreSQL and Prisma.

## API contract

The maintainable API contract is the standalone OpenAPI document at
[`docs/openapi.json`](docs/openapi.json). It is a source artifact for frontend
and deployment consumers, not a runtime documentation route.

The API uses JSON and versioned paths under `/api/v1`.

## Implemented capabilities

- JWT registration and login
- Authenticated profile lookup and updates
- Authenticated password changes
- Author-only article create, update, and delete operations
- Public article listing and reading, with author-only draft access
- Public comment listing, authenticated comment creation, and owner-only deletion
- Authenticated idempotent article likes and unlikes
- Centralized validation and error responses
- CORS, security headers, rate limiting, request logging, and health endpoints
- Prisma migrations and an author seed script

The standalone OpenAPI document describes the current HTTP contract. Account
recovery, refresh-token sessions, email verification, role administration,
media storage, and database-backed audit logging are not yet implemented unless
they are added to the API and Prisma schema in a future change.

## Local setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Copy the environment template and replace placeholder values:

   ```bash
   cp .env.example .env
   ```

3. Generate the Prisma client and apply migrations:

   ```bash
   npm run db:generate
   npm run db:migrate
   npm run db:seed
   ```

4. Start the API:

   ```bash
   npm run dev
   ```

The default URL is `http://localhost:3000`.

Use Node.js 22 or the containerized runtime for the closest match to the
production environment.

## Docker

For local infrastructure only:

```bash
docker compose up --build
```

The Compose configuration waits for PostgreSQL health, runs Prisma migrations,
optionally seeds the author account, and only then starts the API. Set
`AUTHOR_EMAIL`, `AUTHOR_PASSWORD`, and optionally `AUTHOR_NAME` before startup
to seed or update the author account:

```bash
AUTHOR_EMAIL=author@example.com \
AUTHOR_PASSWORD='replace-with-a-strong-password' \
AUTHOR_NAME='Blog Author' \
docker compose up --build
```

The Compose configuration uses placeholder local credentials. Replace secret
values through an environment or secret manager before any hosted deployment.

## Environment

| Variable | Required | Default | Purpose |
| --- | --- | --- | --- |
| `DATABASE_URL` | Yes | None | PostgreSQL connection URL |
| `JWT_SECRET` | Yes | None | Secret used to verify and sign JWTs |
| `JWT_EXPIRES_IN` | No | `1d` | JWT lifetime accepted by `jsonwebtoken` |
| `PORT` | No | `3000` | HTTP server port |
| `TRUSTED_PROXIES` | No | None | Comma-separated proxy IP addresses or Express proxy names |
| `CORS_ALLOWED_ORIGINS` | No | None | Comma-separated approved frontend origins |
| `JSON_BODY_LIMIT` | No | `100kb` | Maximum JSON request body size |
| `LOG_LEVEL` | No | `info` | `debug`, `info`, `warn`, or `error` |
| `SHUTDOWN_TIMEOUT_MS` | No | `10000` | Maximum graceful shutdown duration |
| `STARTUP_DATABASE_RETRIES` | No | `5` | Bounded database readiness attempts |
| `STARTUP_DATABASE_RETRY_MS` | No | `1000` | Delay between database readiness attempts |
| `RATE_LIMIT_ENABLED` | No | `true` outside test; `false` in test | Enables per-process HTTP rate limits |
| `RATE_LIMIT_AUTH_WINDOW_MS` | No | `900000` | Authentication limit window in milliseconds |
| `RATE_LIMIT_REGISTER_MAX` | No | `5` | Registration attempts allowed per auth window |
| `RATE_LIMIT_LOGIN_MAX` | No | `5` | Login attempts allowed per auth window |
| `RATE_LIMIT_ENGAGEMENT_WINDOW_MS` | No | `600000` | Comment and like limit window |
| `RATE_LIMIT_ENGAGEMENT_MAX` | No | `30` | Comment and like operations allowed per window |
| `RATE_LIMIT_PUBLIC_WINDOW_MS` | No | `600000` | Public read limit window |
| `RATE_LIMIT_PUBLIC_MAX` | No | `100` | Public article and comment reads allowed per window |
| `AUTHOR_EMAIL` | Seed only | None | Email for the seeded author account |
| `AUTHOR_PASSWORD` | Seed only | None | Password for the seeded author account |
| `AUTHOR_NAME` | No | None | Optional seeded author name |
| `TEST_DATABASE_URL` | Test only | None | Separate PostgreSQL URL used by the real Prisma integration suite |

Never commit `.env` or real credentials. The examples in `.env.example` are
placeholder values only.

The API applies baseline security headers, including CSP, frame protection,
MIME sniffing protection, and permissions restrictions. HSTS is sent only for
HTTPS requests. Leave `TRUSTED_PROXIES` empty unless the API is behind a known
reverse proxy; when configured, use only the proxy's IP address or subnet, such
as `127.0.0.1,10.0.0.0/8`. Authentication and `/users/me` responses are marked
`no-store` to prevent caching sensitive responses.

Rate limiting uses a per-process in-memory store. Authentication is keyed by
client IP, engagement routes are keyed by authenticated user ID, and public
reads use the user ID when available and otherwise the client IP. Set
`RATE_LIMIT_ENABLED=false` to disable limits locally or in tests. Deployment
platforms running multiple application instances should size and document the
limits per instance or replace the store with shared infrastructure when
instance-wide limits are required.

## Authentication

Send an issued JWT as a bearer token:

```http
Authorization: Bearer <jwt>
```

Article mutation routes require a user with the `AUTHOR` role. Comment and like
routes require authentication but allow both `USER` and `AUTHOR` users.

The current endpoint groups are:

| Group | Routes |
| --- | --- |
| Authentication | `POST /api/v1/auth/register`, `POST /api/v1/auth/login` |
| Profile | `GET/PATCH /api/v1/users/me`, `PUT /api/v1/users/me/password` |
| Articles | `GET/POST /api/v1/articles`, `GET /api/v1/articles/:slug`, `PATCH/DELETE /api/v1/articles/:id` |
| Comments | `GET/POST /api/v1/articles/:slug/comments`, `DELETE /api/v1/articles/:slug/comments/:commentId` |
| Likes | `PUT/DELETE /api/v1/articles/:slug/like` |
| Health | `GET /health/live`, `GET /health/ready` |

## Draft and engagement rules

- Published articles are public.
- A draft can be read only by its authenticated author.
- Drafts are not included in the published article list.
- Comment listing is public and only includes comments on published articles.
- Comment creation requires authentication.
- A comment may be deleted only by the authenticated comment owner.
- Likes are unique per user and article. PUT is idempotent; DELETE removes the
  like and is idempotent.

## Response shapes

Successful responses use:

```json
{
  "success": true,
  "data": {}
}
```

Failed responses use:

```json
{
  "success": false,
  "error": {
    "code": "ERROR_CODE",
    "message": "Human-readable message"
  }
}
```

Validation failures add a `details` array to `error`.

## Tests

```bash
npm test
```

The default suite runs the mocked Node.js integration tests. It also includes
CORS, security-header, rate-limiter, OpenAPI-document, profile/password, and
article route coverage.

For real PostgreSQL coverage, start an isolated test database and run the
focused suite:

```bash
docker compose -f docker-compose.test.yml up -d
TEST_DATABASE_URL='postgresql://awi_blog_test:awi_blog_test@localhost:5433/awi_blog_test?schema=public' \
npm run test:postgres
docker compose -f docker-compose.test.yml down -v
```

The PostgreSQL suite resets only `TEST_DATABASE_URL`, never `DATABASE_URL`.
CI can provision the same database and set `TEST_DATABASE_URL` explicitly.

## Production operations

Required production variables are `DATABASE_URL` and `JWT_SECRET`.
`JWT_EXPIRES_IN` should remain short in production. Configure
`CORS_ALLOWED_ORIGINS` explicitly, and set `TRUSTED_PROXIES` only to trusted
reverse-proxy addresses or subnets. Run migrations and seeding with the same
secrets supplied to the application:

```bash
npm run db:generate
npx prisma migrate deploy
npm run db:seed
npm start
```

Back up PostgreSQL consistently (for example, `pg_dump --format=custom`) before
schema changes and test restore procedures regularly with
`pg_restore --clean --if-exists`. The container restart policy is managed by
the platform; Docker Compose should be run with a restart policy such as
`restart: unless-stopped` in hosted deployments. Keep API containers behind a
TLS-terminating reverse proxy and pass `X-Forwarded-For` and `X-Forwarded-Proto`
only from trusted proxies.

Health probes can use `/health/live` for liveness and `/health/ready` for
database readiness. Rotate `JWT_SECRET` and database credentials out-of-band,
redeploy with the new secret, and verify active-token and API behavior before
revoking old credentials.
