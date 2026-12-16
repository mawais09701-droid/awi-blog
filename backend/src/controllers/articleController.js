const articleService = require('../services/articleService');

async function list(req, res) {
  const limit = req.query.limit === undefined ? 20 : Number(req.query.limit);
  const offset = req.query.offset === undefined ? 0 : Number(req.query.offset);
  const result = await articleService.listPublished(req.user?.id, {
    limit,
    offset,
    q: req.query.q,
    author: req.query.author,
    sort: req.query.sort || 'newest',
  });
  res.status(200).json({ success: true, data: result });
}

async function listAll(req, res) {
  const articles = await articleService.listAllPublished(req.user?.id);
  res.status(200).json({ success: true, data: { articles } });
}

async function getBySlug(req, res) {
  const article = await articleService.getBySlug(req.params.slug, req.user);
  res.status(200).json({ success: true, data: { article } });
}

async function create(req, res) {
  const article = await articleService.create(req.body, req.userId);
  res.status(201).json({ success: true, data: { article } });
}

async function update(req, res) {
  const article = await articleService.update(req.params.id, req.userId, req.body);
  res.status(200).json({ success: true, data: { article } });
}

async function remove(req, res) {
  await articleService.remove(req.params.id, req.userId);
  res.status(200).json({ success: true, data: { message: 'Article deleted.' } });
}

module.exports = { list, listAll, getBySlug, create, update, remove };
