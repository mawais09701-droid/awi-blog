const prisma = require('../../lib/prisma');
const AppError = require('../utils/AppError');

const articleSelect = {
  id: true,
  title: true,
  slug: true,
  content: true,
  published: true,
  createdAt: true,
  updatedAt: true,
};

function articleReadSelect(userId) {
  return {
    ...articleSelect,
    _count: { select: { likes: true } },
    ...(userId ? { likes: { where: { userId }, select: { id: true } } } : {}),
  };
}

function formatPublishedArticle(article) {
  const { _count, likes, ...safeArticle } = article;
  return {
    ...safeArticle,
    likeCount: _count.likes,
    likedByMe: Boolean(likes?.length),
  };
}

function createSlug(title) {
  return title
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function handleSlugConflict(error) {
  if (error.code === 'P2002') {
    throw new AppError(409, 'SLUG_CONFLICT', 'An article with this title already exists.');
  }
  throw error;
}

async function listPublished(userId, pagination = {}) {
  const limit = pagination.limit === undefined ? 20 : Number(pagination.limit);
  const offset = pagination.offset === undefined ? 0 : Number(pagination.offset);
  const where = { published: true };
  if (pagination.q) {
    where.OR = [
      { title: { contains: pagination.q, mode: 'insensitive' } },
      { content: { contains: pagination.q, mode: 'insensitive' } },
    ];
  }
  if (pagination.author) {
    where.author = {
      is: { name: { contains: pagination.author, mode: 'insensitive' } },
    };
  }
  const orderBy =
    pagination.sort === 'oldest'
      ? [{ createdAt: 'asc' }, { id: 'asc' }]
      : [{ createdAt: 'desc' }, { id: 'desc' }];

  const [articles, total] = await Promise.all([
    prisma.article.findMany({
      where,
      orderBy,
      skip: offset,
      take: limit,
      select: articleReadSelect(userId),
    }),
    prisma.article.count({ where }),
  ]);

  return {
    articles: articles.map(formatPublishedArticle),
    pagination: {
      limit,
      offset,
      total,
      hasMore: offset + articles.length < total,
    },
  };
}

async function listAllPublished(userId) {
  const articles = await prisma.article.findMany({
    where: { published: true },
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    select: articleReadSelect(userId),
  });

  return articles.map(formatPublishedArticle);
}

async function getBySlug(slug, user) {
  const article = await prisma.article.findUnique({
    where: { slug },
    select: { ...articleReadSelect(user?.id), authorId: true },
  });

  if (!article) {
    throw new AppError(404, 'ARTICLE_NOT_FOUND', 'Article not found.');
  }

  if (!article.published && !user) {
    throw new AppError(401, 'UNAUTHORIZED', 'Authentication is required to read this draft.');
  }
  if (!article.published && (user.role !== 'AUTHOR' || user.id !== article.authorId)) {
    throw new AppError(403, 'FORBIDDEN', 'Only the article author may read this draft.');
  }

  const { authorId, _count, likes, ...safeArticle } = article;
  if (!article.published) {
    return safeArticle;
  }

  return {
    ...safeArticle,
    likeCount: _count.likes,
    likedByMe: Boolean(likes?.length),
  };
}

async function create(input, authorId) {
  const title = input.title.trim();
  const slug = createSlug(title);
  if (!slug) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Title must contain letters or numbers.');
  }

  try {
    return await prisma.article.create({
      data: {
        title,
        slug,
        content: input.content,
        published: input.published ?? false,
        authorId,
      },
      select: articleSelect,
    });
  } catch (error) {
    handleSlugConflict(error);
  }
}

async function update(id, authorId, input) {
  const existing = await prisma.article.findFirst({
    where: { id, authorId },
    select: { id: true, title: true },
  });
  if (!existing) {
    throw new AppError(404, 'ARTICLE_NOT_FOUND', 'Article not found.');
  }

  const data = {};
  if (input.title !== undefined) {
    data.title = input.title.trim();
    if (data.title !== existing.title) {
      data.slug = createSlug(data.title);
      if (!data.slug) {
        throw new AppError(400, 'VALIDATION_ERROR', 'Title must contain letters or numbers.');
      }
    }
  }
  if (input.content !== undefined) data.content = input.content;
  if (input.published !== undefined) data.published = input.published;

  try {
    return await prisma.article.update({
      where: { id, authorId },
      data,
      select: articleSelect,
    });
  } catch (error) {
    handleSlugConflict(error);
  }
}

async function remove(id, authorId) {
  try {
    return await prisma.article.delete({
      where: { id, authorId },
      select: articleSelect,
    });
  } catch (error) {
    if (error.code === 'P2025') {
      throw new AppError(404, 'ARTICLE_NOT_FOUND', 'Article not found.');
    }
    throw error;
  }
}

module.exports = { listPublished, listAllPublished, getBySlug, create, update, remove };
