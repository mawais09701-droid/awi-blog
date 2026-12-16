
# Copilot Instructions

## Project Overview
- This directory contains the backend and database implementation for Awi Blog.
- Keep frontend implementation outside this backend directory.
- The data model supports one or more author accounts; article creation and management are restricted to users with the `AUTHOR` role.
- Public visitors can list and read published articles.
- `Comment` and `Like` models support public comment listing, authenticated comment creation and owner-only deletion, and authenticated idempotent like/unlike routes for published articles.

## Repository Layout
- `src/server.js` starts the HTTP server and performs graceful Prisma shutdown.
- `src/app.js` creates the Express app, mounts versioned routes under `/api/v1`, and attaches the not-found and error handlers.
- `src/routes/` maps HTTP endpoints to controllers.
- `src/controllers/` handles HTTP requests and JSON response shapes.
- `src/services/` owns business logic and Prisma operations.
- `src/validators/` contains express-validator chains and uses `src/middleware/validateBody.js`.
- `src/middleware/` contains authentication, authorization, validation, and centralized error handling.
- `src/config/env.js` is the centralized application environment configuration.
- `lib/prisma.js` creates the shared Prisma 7 PostgreSQL client.
- `prisma/schema.prisma` contains the Prisma schema and `prisma/migrations/` contains migrations.
- `prisma/seed.js` creates or updates the author account from environment variables.
- `test/` contains Node test-runner integration tests.

## Technology Stack
- Runtime: Node.js
- API framework: Express
- Request validation: express-validator
- Authentication: JSON Web Tokens (JWT)
- Database: PostgreSQL
- Database ORM: Prisma
- Password hashing: bcryptjs
- Environment configuration: dotenv
- Test runner: Node.js `node:test`

## Package and Scripts
- Use CommonJS JavaScript; `package.json` sets `"type": "commonjs"`.
- Existing npm scripts are:
  - `npm start` to run `src/server.js`
  - `npm run dev` for local development with nodemon
  - `npm test` to run `node --test`
  - `npm run db:generate` to generate Prisma Client
  - `npm run db:validate` to validate the Prisma schema
  - `npm run db:migrate` to create and apply development migrations
  - `npm run db:status` to check migration status
  - `npm run db:seed` to seed the author account
- Install dependencies with npm and keep `package-lock.json` in sync.
- Do not add dependencies unless an implemented requirement needs them.

## Coding Standards
- The project will use JavaScript only; do not use TypeScript or create `.ts` or `.tsx` files.
- Use CommonJS module syntax with `require()` and `module.exports`; do not use ES module syntax.
- Write clean, readable, maintainable ES6+ JavaScript.
- Use meaningful variable and function names.
- Prefer `const` over `let` when reassignment is unnecessary.
- Avoid `var`.
- Keep functions focused on a single responsibility.
- Avoid unnecessary complexity and premature abstraction.
- Use camelCase for variables and functions and PascalCase for classes.
- Prefer async/await over raw promise chains.
- Route files should only register middleware and controller handlers.
- Controllers should call services and produce HTTP responses; avoid Prisma and password-hashing logic in controllers.
- Services should own business rules and Prisma operations.
- Keep environment validation in `src/config/env.js`; do not duplicate application configuration loading across normal application modules.

## Request Validation and API Responses
- Validate client request data with express-validator middleware before database or authentication operations.
- Keep endpoint validation chains in dedicated `src/validators/*.js` modules and compose them with `validateBody`.
- `validateBody` rejects unsupported body fields with `checkExact` and returns first-error details in a consistent validation response.
- Reject unsupported request fields with an explicit allowlist; sanitize values only when the intended normalization is clear.
- Keep business invariants in services, and never include submitted sensitive values in validation error responses.
- Never log passwords, JWTs, database credentials, or other secrets.
- Use RESTful routes with clear status codes. Existing API routes are:
  - `/api/v1/auth/register` and `/api/v1/auth/login`
  - `/api/v1/users/me`
  - `/api/v1/articles`
  - `/api/v1/articles/:slug/comments` for listing, creating, and deleting comments
  - `/api/v1/articles/:slug/like` for liking and unliking an article
- Successful responses use `{ success: true, data: ... }`.
- Failed responses use `{ success: false, error: { code, message, ...(details) } }`.
- Preserve specific application error codes such as `VALIDATION_ERROR`, `UNAUTHORIZED`, `FORBIDDEN`, `NOT_FOUND`, `CONFLICT`, and feature-specific codes.
- Use `AppError` for expected application failures and the centralized `errorHandler` for HTTP mapping.
- Do not expose internal database errors or stack traces to API clients.
- Handle missing records, invalid input, duplicate values, and unauthorized access explicitly.

## Authentication and Authorization
- Hash passwords with bcryptjs before storing them.
- Use a bcrypt cost of 12, matching the existing auth and seed implementations.
- Use JWT tokens for authenticated API endpoints.
- Store `JWT_SECRET` and the optional JWT lifetime in `JWT_SECRET` and `JWT_EXPIRES_IN`.
- Use `authenticateToken` for required authentication and `authenticateToken.optional` for optional draft-access authentication.
- Use `requireAuthor` for author-only article mutations.
- `req.userId` is the authenticated user ID and `req.user` contains the authenticated user's ID and role.
- Do not commit `.env` files or credentials.
- Restrict article creation and management to the author.
- Require authentication to create/delete comments or like/unlike articles; allow both `USER` and `AUTHOR` roles to engage with published articles, and restrict comment deletion to its owner.
- Keep authorization checks server-side; do not rely on frontend enforcement.
- Never return `passwordHash` or other sensitive fields in API responses.
- Keep comment ownership and like uniqueness/idempotency rules in services.

## Prisma and Database
- Keep the Prisma schema in `prisma/schema.prisma`.
- Keep database migrations in `prisma/migrations/`.
- Use a PostgreSQL `DATABASE_URL` environment variable.
- Prisma 7 is configured through `prisma.config.js` and uses `@prisma/adapter-pg` through `lib/prisma.js`.
- Import the shared Prisma client from `lib/prisma`, not directly from generated internals.
- Generate the Prisma client after schema changes.
- Run migrations for database schema changes.
- Use Prisma transactions for features that require atomic database operations.
- Use explicit Prisma `select` objects to exclude sensitive fields and unrelated API data.
- Map known Prisma codes at the service or centralized error-handler level; `P2025` is not found, `P2002` is conflict.
- Do not manually edit generated Prisma client files.
- Preserve cascade/restrict delete behavior and unique constraints declared in the schema.

## Environment and Project Setup
- Required application environment variables: `DATABASE_URL` and `JWT_SECRET`.
- `PORT` defaults to `3000` and `JWT_EXPIRES_IN` defaults to `1d`.
- Keep secrets in `.env`; use `.env.example` for non-secret setup values.
- Prisma seeding additionally requires `AUTHOR_EMAIL` and `AUTHOR_PASSWORD`; `AUTHOR_NAME` is optional.
- Do not commit real credentials or `.env`.
- If environment validation changes, update both `src/config/env.js` and `.env.example` where appropriate.

## Testing
- Run the smallest relevant test with `node --test test/<test-file>.js`, or run the complete suite with `npm test`.
- Tests use Node's built-in test runner and start the Express app on ephemeral HTTP ports.
- Tests mock Prisma by replacing the resolved `lib/prisma` module in `require.cache`.
- Set `JWT_SECRET`, `JWT_EXPIRES_IN`, and `DATABASE_URL` in tests before importing application modules.
- Test success paths, validation, authorization, ownership, missing records, duplicate records, and sensitive-field exclusion.
- Preserve the existing JSON success/error shapes and HTTP status assertions.
- When adding routes or request fields, add focused integration coverage and reject unexpected fields.

## Before Making Changes
1. Inspect the existing project structure.
2. Understand the relevant files and their relationships.
3. Identify the simplest appropriate solution.
4. Check `package.json` before using dependencies.
5. Preserve existing behavior unless a change is explicitly requested.
6. Follow the route -> controller -> service -> Prisma flow.
7. Explain significant architectural decisions.

## After Making Changes
1. Check syntax and runtime errors.
2. Run the smallest relevant test or validation command.
3. Run schema validation or migrations for Prisma changes.
4. Verify that changed behavior and existing response shapes remain intact.
5. Summarize the changes made.
6. Mention anything that still needs attention.

## Important Rules
- Do not assume a library or framework is installed.
- Check package.json before using dependencies.
- Do not invent project requirements.
- Ask for clarification when an important requirement is ambiguous.
