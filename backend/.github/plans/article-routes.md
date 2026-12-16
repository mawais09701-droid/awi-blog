# Article Routes Implementation Plan

## Problem and approach

Implement RESTful article routes in the existing Express/Prisma API, reusing its CommonJS, controller/service, authentication, and centralized error-handling patterns. The Prisma `Article` model already contains the required fields and relations, and `UserRole` already distinguishes `AUTHOR`; no schema migration or new dependency is expected.

## Route contract

| Method | Endpoint | Access | Behavior |
| --- | --- | --- | --- |
| `GET` | `/api/v1/articles` | Public | List published articles, newest first; drafts are excluded. |
| `GET` | `/api/v1/articles/:slug` | Public / author | Resolve by unique slug. Published articles are public; only the author may read their drafts. |
| `POST` | `/api/v1/articles` | Author | Create an article with validated title/content, generate a unique slug from the title, and associate it with the authenticated author. |
| `PATCH` | `/api/v1/articles/:id` | Author | Update permitted article fields, including publish/unpublish; regenerate the slug when the title changes. |
| `DELETE` | `/api/v1/articles/:id` | Author | Permanently delete the article; the existing schema cascades deletion to comments and likes. |

Authorization should require `AUTHOR` and constrain management operations to the authenticated author's `authorId`. New articles should default to drafts unless `published` is explicitly accepted as a validated boolean. Slug collisions should return a conflict response; missing records, invalid input, and unauthorized access should use the existing `AppError` and error-handler response format.

## Implementation tasks

1. Extend authentication context with the user's role and add/reuse an author-only authorization guard.
2. Add article service functions for listing, slug lookup, create, update, and delete, with input validation, safe selected fields, draft visibility, and slug-conflict handling.
3. Add article controller and routes, mount them at `/api/v1/articles`, and preserve the existing response/error conventions.
4. Add focused API tests using the existing Node test runner and Prisma-mocking style, covering public visibility, author access to drafts, author-only mutations, validation, slug collisions, unpublishing, and cascading deletion behavior where testable.
5. Verify the relevant tests and Prisma schema validation; no database migration is planned.

## Notes and considerations

- Existing auth middleware attaches the user identity but currently selects only `id`; author checks will need the role in the authenticated context.
- Public registration assigns the `USER` role. Granting the `AUTHOR` role must remain a trusted administrative/setup action, not an article-route capability.
- The schema's `onDelete: Cascade` behavior means deleting an article also removes its comments and likes; this plan retains that behavior.
- Keep comments and likes as separate API features rather than nested routes in this article-route scope.
