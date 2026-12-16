const express = require('express');
const authenticateToken = require('../middleware/authenticateToken');
const requireAuthor = require('../middleware/requireAuthor');
const articleController = require('../controllers/articleController');
const articleEngagementController = require('../controllers/articleEngagementController');
const articleValidators = require('../validators/articleValidators');
const articleEngagementValidators = require('../validators/articleEngagementValidators');
const config = require('../config/env');
const createRateLimiter = require('../middleware/rateLimiter');

const router = express.Router();

const publicReadLimiter = createRateLimiter({
  windowMs: config.rateLimitPublicWindowMs,
  max: config.rateLimitPublicMax,
  enabled: config.rateLimitEnabled,
  message: 'Too many public API requests. Please try again later.',
});

const engagementLimiter = createRateLimiter({
  windowMs: config.rateLimitEngagementWindowMs,
  max: config.rateLimitEngagementMax,
  enabled: config.rateLimitEnabled,
  message: 'Too many article engagement requests. Please try again later.',
});

router.get('/', authenticateToken.optional, publicReadLimiter, ...articleValidators.list, articleController.list);
router.get('/:slug', authenticateToken.optional, publicReadLimiter, articleController.getBySlug);
router.get(
  '/:slug/comments',
  publicReadLimiter,
  ...articleEngagementValidators.listComments,
  articleEngagementController.listComments,
);
router.post(
  '/:slug/comments',
  authenticateToken,
  engagementLimiter,
  ...articleEngagementValidators.createComment,
  articleEngagementController.createComment,
);
router.delete('/:slug/comments/:commentId', authenticateToken, engagementLimiter, articleEngagementController.deleteComment);
router.put('/:slug/like', authenticateToken, engagementLimiter, articleEngagementController.likeArticle);
router.delete('/:slug/like', authenticateToken, engagementLimiter, articleEngagementController.unlikeArticle);
router.post('/', authenticateToken, requireAuthor, ...articleValidators.create, articleController.create);
router.patch('/:id', authenticateToken, requireAuthor, ...articleValidators.update, articleController.update);
router.delete('/:id', authenticateToken, requireAuthor, articleController.remove);

module.exports = router;
