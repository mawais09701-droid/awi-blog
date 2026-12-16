# API Documentation Plan

## Goal

Document the versioned API contract for frontend and deployment consumers.

## Current state

- Endpoints are implemented and partially described in historical plan files.
- No OpenAPI or Swagger document exists.
- Response and error shapes are defined by implementation and instructions.

## Implementation tasks

1. Create an API specification covering authentication, users, articles, comments, and likes.
2. Document required authentication and author role requirements.
3. Document success response shapes and feature-specific errors.
4. Document draft visibility and ownership rules.
5. Provide local setup and environment requirements.
6. Keep the specification synchronized with route validation.
7. Decide whether to serve documentation through a route or as a source artifact only.

## Validation

- All implemented route paths and methods appear in the specification.
- Required request fields and allowed fields match validators.
- Authorization requirements and status codes are accurate.
- Example payloads contain no real secrets.

## Acceptance criteria

- Frontend developers have a maintainable contract.
- API status codes and response shapes are discoverable.
