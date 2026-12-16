const prisma = require('../../lib/prisma');
const AppError = require('../utils/AppError');

const commentSelect = {
  id: true,
  content: true,
  createdAt: true,
  user: { select: { id: true, name: true } },
};

async function getPublishedArticleId(slug) {
  const article = await prisma.article.findUnique({
    where: { slug },
    select: { id: true, published: true },
  });

  if (!article || !article.published) {
    throw new AppError(404, 'ARTICLE_NOT_FOUND', 'Article not found.');
  }

  return article.id;
}

async function listComments(slug, pagination = {}) {
  const articleId = await getPublishedArticleId(slug);
  const limit = pagination.limit === undefined ? 20 : Number(pagination.limit);
  const offset = pagination.offset === undefined ? 0 : Number(pagination.offset);
  const [comments, total] = await Promise.all([
    prisma.comment.findMany({
      where: { articleId },
      orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
      skip: offset,
      take: limit,
      select: commentSelect,
    }),
    prisma.comment.count({ where: { articleId } }),
  ]);
  return {
    comments,
    pagination: {
      limit,
      offset,
      total,
      hasMore: offset + comments.length < total,
    },
  };
}

async function createComment(slug, userId, content) {
  const articleId = await getPublishedArticleId(slug);
  return prisma.comment.create({
    data: { content, articleId, userId },
    select: commentSelect,
  });
}

async function deleteComment(slug, commentId, userId) {
  const articleId = await getPublishedArticleId(slug);
  const comment = await prisma.comment.findFirst({
    where: { id: commentId, articleId },
    select: { userId: true },
  });

  if (!comment) {
    throw new AppError(404, 'COMMENT_NOT_FOUND', 'Comment not found.');
  }
  if (comment.userId !== userId) {
    throw new AppError(403, 'FORBIDDEN', 'You may only delete your own comments.');
  }

  try {
    return await prisma.comment.delete({
      where: { id: commentId },
      select: commentSelect,
    });
  } catch (error) {
    if (error.code === 'P2025') {
      throw new AppError(404, 'COMMENT_NOT_FOUND', 'Comment not found.');
    }
    throw error;
  }
}

async function likeArticle(slug, userId) {
  const articleId = await getPublishedArticleId(slug);
  await prisma.like.upsert({
    where: { userId_articleId: { userId, articleId } },
    create: { userId, articleId },
    update: {},
    select: { id: true },
  });
}

async function unlikeArticle(slug, userId) {
  const articleId = await getPublishedArticleId(slug);
  await prisma.like.deleteMany({ where: { userId, articleId } });
}

module.exports = { listComments, createComment, deleteComment, likeArticle, unlikeArticle };
