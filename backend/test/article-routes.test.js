const test = require('node:test');
const assert = require('node:assert/strict');

process.env.JWT_SECRET = 'test-secret-that-is-at-least-32-characters';
process.env.JWT_EXPIRES_IN = '1h';
process.env.DATABASE_URL = 'postgresql://test:test@localhost:5432/test';

const prismaPath = require.resolve('../lib/prisma');
const users = new Map([
  ['author-id', { id: 'author-id', name: 'Author', role: 'AUTHOR' }],
  ['reader-id', { id: 'reader-id', name: 'Reader', role: 'USER' }],
  ['other-author-id', { id: 'other-author-id', name: 'Other Author', role: 'AUTHOR' }],
]);
const articles = new Map();
const comments = [];
const likes = [];

function selectFields(record, select) {
  if (!select) return record;
  const result = {};
  for (const [key, selection] of Object.entries(select)) {
    if (selection === true) {
      result[key] = record[key];
    } else if (key === '_count') {
      result._count = {
        likes: likes.filter((like) => like.articleId === record.id).length,
      };
    } else if (key === 'likes') {
      result.likes = likes
        .filter((like) => like.articleId === record.id && like.userId === selection.where.userId)
        .map((like) => selectFields(like, selection.select));
    } else if (key === 'user') {
      result.user = selectFields(users.get(record.userId), selection.select);
    }
  }
  return result;
}

function prismaError(code) {
  const error = new Error(code);
  error.code = code;
  return error;
}

const mockPrisma = {
  user: {
    async findUnique({ where, select }) {
      const user = users.get(where.id);
      return user ? selectFields(user, select) : null;
    },
  },
  article: {
    async findMany({ where, orderBy, select, skip = 0, take }) {
      const results = [...articles.values()].filter((article) => article.published === where.published);
      results.sort((left, right) => {
        const createdDifference = right.createdAt - left.createdAt;
        if (createdDifference !== 0) return createdDifference;
        return right.id.localeCompare(left.id);
      });
      if (
        orderBy?.[0]?.createdAt !== 'desc' ||
        orderBy?.[1]?.id !== 'desc'
      ) {
        throw new Error('Unsupported article ordering.');
      }
      const paged = results.slice(skip, take === undefined ? undefined : skip + take);
      return paged.map((article) => selectFields(article, select));
    },
    async count({ where }) {
      return [...articles.values()].filter((article) => article.published === where.published).length;
    },
    async findUnique({ where, select }) {
      const article = [...articles.values()].find((candidate) => candidate.slug === where.slug);
      return article ? selectFields(article, select) : null;
    },
    async findFirst({ where, select }) {
      const article = articles.get(where.id);
      return article && article.authorId === where.authorId ? selectFields(article, select) : null;
    },
    async create({ data, select }) {
      if ([...articles.values()].some((article) => article.slug === data.slug)) {
        throw prismaError('P2002');
      }

      const article = {
        id: `article-${articles.size + 1}`,
        ...data,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      articles.set(article.id, article);
      return selectFields(article, select);
    },
    async update({ where, data, select }) {
      const article = articles.get(where.id);
      if (!article || article.authorId !== where.authorId) throw prismaError('P2025');
      if (
        data.slug !== undefined &&
        [...articles.values()].some((candidate) => candidate.slug === data.slug && candidate.id !== article.id)
      ) {
        throw prismaError('P2002');
      }

      Object.assign(article, data, { updatedAt: new Date() });
      return selectFields(article, select);
    },
    async delete({ where, select }) {
      const article = articles.get(where.id);
      if (!article || article.authorId !== where.authorId) throw prismaError('P2025');

      articles.delete(article.id);
      for (let index = comments.length - 1; index >= 0; index -= 1) {
        if (comments[index].articleId === article.id) comments.splice(index, 1);
      }
      for (let index = likes.length - 1; index >= 0; index -= 1) {
        if (likes[index].articleId === article.id) likes.splice(index, 1);
      }
      return selectFields(article, select);
    },
  },
  comment: {
    async findMany({ where, orderBy, select, skip = 0, take }) {
      const results = comments.filter((comment) => comment.articleId === where.articleId);
      results.sort((left, right) => left.createdAt - right.createdAt);
      if (
        orderBy?.[0]?.createdAt !== 'asc' ||
        orderBy?.[1]?.id !== 'asc'
      ) {
        throw new Error('Unsupported comment ordering.');
      }
      const paged = results.slice(skip, take === undefined ? undefined : skip + take);
      return paged.map((comment) => selectFields(comment, select));
    },
    async count({ where }) {
      return comments.filter((comment) => comment.articleId === where.articleId).length;
    },
    async create({ data, select }) {
      const comment = {
        id: `comment-${comments.length + 1}`,
        ...data,
        createdAt: new Date(),
      };
      comments.push(comment);
      return selectFields(comment, select);
    },
    async findFirst({ where, select }) {
      const comment = comments.find(
        (candidate) => candidate.id === where.id && candidate.articleId === where.articleId,
      );
      return comment ? selectFields(comment, select) : null;
    },
    async delete({ where, select }) {
      const index = comments.findIndex((comment) => comment.id === where.id);
      if (index < 0) throw prismaError('P2025');
      const [comment] = comments.splice(index, 1);
      return selectFields(comment, select);
    },
  },
  like: {
    async upsert({ where, create, select }) {
      const { userId, articleId } = where.userId_articleId;
      let like = likes.find((candidate) => candidate.userId === userId && candidate.articleId === articleId);
      if (!like) {
        like = { id: `like-${likes.length + 1}`, ...create, createdAt: new Date() };
        likes.push(like);
      }
      return selectFields(like, select);
    },
    async deleteMany({ where }) {
      const matching = likes.filter(
        (like) => like.userId === where.userId && like.articleId === where.articleId,
      );
      for (const like of matching) {
        likes.splice(likes.indexOf(like), 1);
      }
      return { count: matching.length };
    },
  },
  async $disconnect() {},
};

require.cache[prismaPath] = {
  id: prismaPath,
  filename: prismaPath,
  loaded: true,
  exports: mockPrisma,
};

const app = require('../src/app');
const createToken = require('../src/utils/createToken');
const authorToken = createToken('author-id');
const readerToken = createToken('reader-id');
const otherAuthorToken = createToken('other-author-id');

function addArticle({ id, title, slug, published, authorId, createdAt }) {
  articles.set(id, {
    id,
    title,
    slug,
    content: `${title} content`,
    published,
    authorId,
    createdAt,
    updatedAt: createdAt,
  });
}

async function request(baseUrl, method, path, body, token) {
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;

  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return { status: response.status, body: await response.json() };
}

test('article routes enforce visibility, author access, validation, and ownership', async (t) => {
  articles.clear();
  comments.length = 0;
  likes.length = 0;

  const now = Date.now();
  addArticle({
    id: 'published-old',
    title: 'Older Published',
    slug: 'older-published',
    published: true,
    authorId: 'author-id',
    createdAt: new Date(now - 1000),
  });
  addArticle({
    id: 'published-new',
    title: 'Newer Published',
    slug: 'newer-published',
    published: true,
    authorId: 'author-id',
    createdAt: new Date(now),
  });
  addArticle({
    id: 'draft',
    title: 'Draft',
    slug: 'draft',
    published: false,
    authorId: 'author-id',
    createdAt: new Date(now + 1000),
  });

  const server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  t.after(() => server.close());
  const baseUrl = `http://127.0.0.1:${server.address().port}`;

  for (let index = 0; index < 21; index += 1) {
    addArticle({
      id: `root-extra-${index}`,
      title: `Root Extra ${index}`,
      slug: `root-extra-${index}`,
      published: true,
      authorId: 'author-id',
      createdAt: new Date(now + index + 2000),
    });
  }

  const rootListing = await request(baseUrl, 'GET', '/');
  assert.equal(rootListing.status, 200);
  assert.equal(rootListing.body.data.articles.length, 23);
  assert.equal(rootListing.body.data.articles.some((article) => article.slug === 'draft'), false);
  assert.equal('pagination' in rootListing.body.data, false);
  for (let index = 0; index < 21; index += 1) {
    articles.delete(`root-extra-${index}`);
  }

  const listing = await request(baseUrl, 'GET', '/api/v1/articles');
  assert.equal(listing.status, 200);
  assert.deepEqual(listing.body.data.articles.map((article) => article.slug), [
    'newer-published',
    'older-published',
  ]);
  assert.deepEqual(listing.body.data.pagination, {
    limit: 20,
    offset: 0,
    total: 2,
    hasMore: false,
  });

  const pagedListing = await request(baseUrl, 'GET', '/api/v1/articles?limit=1&offset=1');
  assert.equal(pagedListing.status, 200);
  assert.deepEqual(pagedListing.body.data.articles.map((article) => article.slug), [
    'older-published',
  ]);
  assert.deepEqual(pagedListing.body.data.pagination, {
    limit: 1,
    offset: 1,
    total: 2,
    hasMore: false,
  });

  const invalidLimit = await request(baseUrl, 'GET', '/api/v1/articles?limit=101');
  assert.equal(invalidLimit.status, 400);
  assert.equal(invalidLimit.body.error.code, 'VALIDATION_ERROR');
  const invalidOffset = await request(baseUrl, 'GET', '/api/v1/articles?offset=-1');
  assert.equal(invalidOffset.status, 400);
  assert.equal(invalidOffset.body.error.code, 'VALIDATION_ERROR');
  const unsupportedQuery = await request(baseUrl, 'GET', '/api/v1/articles?search=article');
  assert.equal(unsupportedQuery.status, 400);
  assert.equal(unsupportedQuery.body.error.code, 'VALIDATION_ERROR');
  assert.equal('authorId' in listing.body.data.articles[0], false);

  const publicArticle = await request(baseUrl, 'GET', '/api/v1/articles/newer-published');
  assert.equal(publicArticle.status, 200);
  assert.equal(publicArticle.body.data.article.slug, 'newer-published');
  assert.equal(publicArticle.body.data.article.likeCount, 0);
  assert.equal(publicArticle.body.data.article.likedByMe, false);

  const anonymousComment = await request(
    baseUrl,
    'POST',
    '/api/v1/articles/newer-published/comments',
    { content: 'Anonymous comment.' },
  );
  assert.equal(anonymousComment.status, 401);

  const emptyComment = await request(
    baseUrl,
    'POST',
    '/api/v1/articles/newer-published/comments',
    { content: '   ' },
    readerToken,
  );
  assert.equal(emptyComment.status, 400);
  assert.equal(emptyComment.body.error.code, 'VALIDATION_ERROR');

  const unsupportedCommentField = await request(
    baseUrl,
    'POST',
    '/api/v1/articles/newer-published/comments',
    { content: 'Valid comment.', userId: 'other-author-id' },
    readerToken,
  );
  assert.equal(unsupportedCommentField.status, 400);
  assert.equal(unsupportedCommentField.body.error.code, 'VALIDATION_ERROR');

  const createdComment = await request(
    baseUrl,
    'POST',
    '/api/v1/articles/newer-published/comments',
    { content: 'A reader comment.' },
    readerToken,
  );
  assert.equal(createdComment.status, 201);
  assert.equal(createdComment.body.data.comment.content, 'A reader comment.');
  assert.deepEqual(createdComment.body.data.comment.user, { id: 'reader-id', name: 'Reader' });
  assert.equal('passwordHash' in createdComment.body.data.comment.user, false);

  const listedComments = await request(
    baseUrl,
    'GET',
    '/api/v1/articles/newer-published/comments',
  );
  assert.equal(listedComments.status, 200);
  assert.equal(listedComments.body.data.comments.length, 1);
  assert.equal(listedComments.body.data.pagination.total, 1);

  const otherUserDelete = await request(
    baseUrl,
    'DELETE',
    `/api/v1/articles/newer-published/comments/${createdComment.body.data.comment.id}`,
    undefined,
    authorToken,
  );
  assert.equal(otherUserDelete.status, 403);
  const commentDelete = await request(
    baseUrl,
    'DELETE',
    `/api/v1/articles/newer-published/comments/${createdComment.body.data.comment.id}`,
    undefined,
    readerToken,
  );
  assert.equal(commentDelete.status, 200);

  const draftComments = await request(baseUrl, 'GET', '/api/v1/articles/draft/comments');
  assert.equal(draftComments.status, 404);
  const draftComment = await request(
    baseUrl,
    'POST',
    '/api/v1/articles/draft/comments',
    { content: 'Draft comments are disabled.' },
    readerToken,
  );
  assert.equal(draftComment.status, 404);

  const anonymousLike = await request(baseUrl, 'PUT', '/api/v1/articles/newer-published/like');
  assert.equal(anonymousLike.status, 401);
  const authorLike = await request(
    baseUrl,
    'PUT',
    '/api/v1/articles/older-published/like',
    undefined,
    authorToken,
  );
  assert.equal(authorLike.status, 200);
  const repeatedAuthorLike = await request(
    baseUrl,
    'PUT',
    '/api/v1/articles/older-published/like',
    undefined,
    authorToken,
  );
  assert.equal(repeatedAuthorLike.status, 200);
  const readerLike = await request(
    baseUrl,
    'PUT',
    '/api/v1/articles/newer-published/like',
    undefined,
    readerToken,
  );
  assert.equal(readerLike.status, 200);
  const repeatedReaderLike = await request(
    baseUrl,
    'PUT',
    '/api/v1/articles/newer-published/like',
    undefined,
    readerToken,
  );
  assert.equal(repeatedReaderLike.status, 200);

  const personalizedListing = await request(
    baseUrl,
    'GET',
    '/api/v1/articles',
    undefined,
    readerToken,
  );
  const listedNewArticle = personalizedListing.body.data.articles.find(
    (article) => article.slug === 'newer-published',
  );
  const listedOldArticle = personalizedListing.body.data.articles.find(
    (article) => article.slug === 'older-published',
  );
  assert.equal(listedNewArticle.likeCount, 1);
  assert.equal(listedNewArticle.likedByMe, true);
  assert.equal(listedOldArticle.likeCount, 1);
  assert.equal(listedOldArticle.likedByMe, false);

  const draftLike = await request(
    baseUrl,
    'PUT',
    '/api/v1/articles/draft/like',
    undefined,
    readerToken,
  );
  assert.equal(draftLike.status, 404);
  const readerUnlike = await request(
    baseUrl,
    'DELETE',
    '/api/v1/articles/newer-published/like',
    undefined,
    readerToken,
  );
  assert.equal(readerUnlike.status, 200);
  const repeatedReaderUnlike = await request(
    baseUrl,
    'DELETE',
    '/api/v1/articles/newer-published/like',
    undefined,
    readerToken,
  );
  assert.equal(repeatedReaderUnlike.status, 200);

  const unlikedArticle = await request(
    baseUrl,
    'GET',
    '/api/v1/articles/newer-published',
    undefined,
    readerToken,
  );
  assert.equal(unlikedArticle.body.data.article.likeCount, 0);
  assert.equal(unlikedArticle.body.data.article.likedByMe, false);

  const anonymousDraft = await request(baseUrl, 'GET', '/api/v1/articles/draft');
  assert.equal(anonymousDraft.status, 401);
  const readerDraft = await request(baseUrl, 'GET', '/api/v1/articles/draft', undefined, readerToken);
  assert.equal(readerDraft.status, 403);
  const otherAuthorDraft = await request(baseUrl, 'GET', '/api/v1/articles/draft', undefined, otherAuthorToken);
  assert.equal(otherAuthorDraft.status, 403);
  const authorDraft = await request(baseUrl, 'GET', '/api/v1/articles/draft', undefined, authorToken);
  assert.equal(authorDraft.status, 200);

  const readerCreate = await request(
    baseUrl,
    'POST',
    '/api/v1/articles',
    { title: 'Rejected', content: 'Reader cannot publish.' },
    readerToken,
  );
  assert.equal(readerCreate.status, 403);

  const missingTitle = await request(
    baseUrl,
    'POST',
    '/api/v1/articles',
    { title: '   ', content: 'Valid content.' },
    authorToken,
  );
  assert.equal(missingTitle.status, 400);

  const invalidPublished = await request(
    baseUrl,
    'POST',
    '/api/v1/articles',
    { title: 'Invalid Published', content: 'Valid content.', published: 'true' },
    authorToken,
  );
  assert.equal(invalidPublished.status, 400);

  const unsupportedArticleField = await request(
    baseUrl,
    'POST',
    '/api/v1/articles',
    { title: 'Unsupported Field', content: 'Article body.', authorId: 'other-author-id' },
    authorToken,
  );
  assert.equal(unsupportedArticleField.status, 400);
  assert.equal(unsupportedArticleField.body.error.code, 'VALIDATION_ERROR');

  const created = await request(
    baseUrl,
    'POST',
    '/api/v1/articles',
    { title: 'New Article!', content: 'Article body.' },
    authorToken,
  );
  assert.equal(created.status, 201);
  assert.equal(created.body.data.article.slug, 'new-article');
  assert.equal(created.body.data.article.published, false);
  assert.equal('authorId' in created.body.data.article, false);

  const emptyUpdate = await request(
    baseUrl,
    'PATCH',
    `/api/v1/articles/${created.body.data.article.id}`,
    {},
    authorToken,
  );
  assert.equal(emptyUpdate.status, 400);
  assert.equal(emptyUpdate.body.error.code, 'VALIDATION_ERROR');

  const duplicateSlug = await request(
    baseUrl,
    'POST',
    '/api/v1/articles',
    { title: 'New Article!', content: 'Another body.' },
    authorToken,
  );
  assert.equal(duplicateSlug.status, 409);
  assert.equal(duplicateSlug.body.error.code, 'SLUG_CONFLICT');

  const unauthorizedUpdate = await request(
    baseUrl,
    'PATCH',
    `/api/v1/articles/${created.body.data.article.id}`,
    { title: 'Updated Title' },
    otherAuthorToken,
  );
  assert.equal(unauthorizedUpdate.status, 404);

  const publish = await request(
    baseUrl,
    'PATCH',
    `/api/v1/articles/${created.body.data.article.id}`,
    { title: 'Updated Article', published: true },
    authorToken,
  );
  assert.equal(publish.status, 200);
  assert.equal(publish.body.data.article.slug, 'updated-article');
  assert.equal(publish.body.data.article.published, true);

  const unpublish = await request(
    baseUrl,
    'PATCH',
    `/api/v1/articles/${created.body.data.article.id}`,
    { published: false },
    authorToken,
  );
  assert.equal(unpublish.status, 200);
  const hiddenAfterUnpublishing = await request(baseUrl, 'GET', '/api/v1/articles/updated-article');
  assert.equal(hiddenAfterUnpublishing.status, 401);

  comments.push({ articleId: created.body.data.article.id });
  likes.push({ articleId: created.body.data.article.id });
  const deleted = await request(
    baseUrl,
    'DELETE',
    `/api/v1/articles/${created.body.data.article.id}`,
    undefined,
    authorToken,
  );
  assert.equal(deleted.status, 200);
  assert.equal(articles.has(created.body.data.article.id), false);
  assert.equal(comments.some((comment) => comment.articleId === created.body.data.article.id), false);
  assert.equal(likes.some((like) => like.articleId === created.body.data.article.id), false);
});
