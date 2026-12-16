const articleEngagementService = require('../services/articleEngagementService');

async function listComments(req, res) {
  const limit = req.query.limit === undefined ? 20 : Number(req.query.limit);
  const offset = req.query.offset === undefined ? 0 : Number(req.query.offset);
  const result = await articleEngagementService.listComments(req.params.slug, { limit, offset });
  res.status(200).json({ success: true, data: result });
}

async function createComment(req, res) {
  const comment = await articleEngagementService.createComment(
    req.params.slug,
    req.userId,
    req.body.content,
  );
  res.status(201).json({ success: true, data: { comment } });
}

async function deleteComment(req, res) {
  await articleEngagementService.deleteComment(req.params.slug, req.params.commentId, req.userId);
  res.status(200).json({
    success: true,
    data: { message: 'Comment deleted.' },
  });
}

async function likeArticle(req, res) {
  await articleEngagementService.likeArticle(req.params.slug, req.userId);
  res.status(200).json({ success: true, data: { liked: true } });
}

async function unlikeArticle(req, res) {
  await articleEngagementService.unlikeArticle(req.params.slug, req.userId);
  res.status(200).json({ success: true, data: { liked: false } });
}

module.exports = { listComments, createComment, deleteComment, likeArticle, unlikeArticle };
