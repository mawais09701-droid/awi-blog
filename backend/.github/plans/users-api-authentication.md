# Express Users API and Authentication Implementation Plan

## Current project state

- The backend is a scaffold; it does not yet have an Express application, server entry point, or user routes/controllers.
- The project already depends on Express 5, Prisma 7, PostgreSQL, bcryptjs, and jsonwebtoken, so the planned work should not require additional dependencies.
- Prisma's PostgreSQL schema includes a `User` model with a unique email, optional name, password hash, and article/comment/like relations.
- A Prisma client singleton already exists in `lib/prisma.js`, and an initial database migration is present.
- `.env.example` documents `DATABASE_URL`; JWT configuration is not documented yet.

## Implementation plan

### 1. Set up the Express application and server

- Add an application entry point that configures JSON parsing, mounts `/api` routes, handles unknown routes, and uses centralized error middleware.
- Add a server entry point that loads validated configuration, starts listening on `PORT`, and disconnects Prisma during graceful shutdown.
- Add development and production start scripts to `package.json`.

### 2. Add user and authentication routes/controllers

Implement these endpoints:

| Method | Endpoint | Purpose | Access |
| --- | --- | --- | --- |
| `POST` | `/api/v1/auth/register` | Validate input, create a regular user, return a safe user profile | Public |
| `POST` | `/api/v1/auth/login` | Verify credentials and return a JWT and safe user profile | Public |
| `GET` | `/api/v1/users/me` | Return the authenticated user's profile | Authenticated |
| `PATCH` | `/api/v1/users/me` | Update permitted profile fields | Authenticated |

Keep route definitions thin. Controllers should handle HTTP input/output, while a user service owns business logic and Prisma operations. Do not expose a general user listing endpoint unless a product requirement calls for one.

### 3. Implement Prisma user queries

- Register with `prisma.user.create`, storing only a bcrypt password hash.
- Look up accounts for login with `prisma.user.findUnique({ where: { email } })`.
- Resolve the authenticated user with `prisma.user.findUnique({ where: { id } })`.
- Update only permitted profile fields with `prisma.user.update`.
- Explicitly select or serialize response fields so `passwordHash` is never returned.
- Handle duplicate email and missing-user cases explicitly and return appropriate API errors.

### 4. Add authentication and configuration

- Add bearer-token middleware that verifies JWTs and attaches the authenticated user identity to the request.
- Centralize configuration and validate `JWT_SECRET`, token expiry, `PORT`, and the existing `DATABASE_URL` before starting the server.
- Document non-secret JWT settings in `.env.example`; do not commit real credentials or secrets.
- Use consistent JSON error responses. Return `401` for missing or invalid credentials, and never log passwords or tokens.

### 5. Decide how to enforce author-only actions

The current `User` model has no role, while project guidance restricts article management to the author. If the API needs to enforce this rule:

- Add a role field (for example, `USER` and `AUTHOR`) and create a Prisma migration.
- Make public registration always assign the regular-user role.
- Define a trusted way to grant author privileges; never allow clients to assign their own role.

Resolve this decision before implementing article-management authorization.

### 6. Verify the implementation

- Add focused tests for registration, duplicate email, successful and failed login, protected profile access, and exclusion of `passwordHash` from responses.
- Run Prisma validation and client generation.
- Run the relevant tests and verify the server starts with valid environment configuration and a reachable database.

## Suggested file layout

```text
src/
  app.js
  server.js
  config/
    env.js
  controllers/
    authController.js
    userController.js
  middleware/
    authenticateToken.js
    errorHandler.js
  routes/
    authRoutes.js
    userRoutes.js
  services/
    authService.js
    userService.js
  utils/
    createToken.js
lib/
  prisma.js
```

Keep the existing Prisma singleton unless implementation reveals a specific need to change it. Use CommonJS modules and JavaScript, consistent with the project conventions.
