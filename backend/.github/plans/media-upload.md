# Article Media Upload Plan

## Goal

Support secure image or media attachment for articles.

## Scope

Requires a storage provider decision and a possible article-media schema relation.

## Implementation tasks

1. Define supported media types and maximum file sizes.
2. Decide between object storage, local storage, or another provider.
3. Add authenticated author-only upload endpoints.
4. Validate file type using content and metadata.
5. Generate unique server-side keys and public URLs.
6. Associate uploads with articles or users as appropriate.
7. Delete orphaned or article-owned media on article removal.

## Validation

- Unsupported files are rejected.
- Oversized files are rejected before storage.
- Users cannot upload as authors unless authorized.
- Deleting articles applies the documented media cleanup behavior.

## Acceptance criteria

- Media uploads are authorized and validated.
- Storage credentials and private paths are not exposed to clients.
