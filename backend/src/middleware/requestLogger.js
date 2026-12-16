const { randomUUID } = require('crypto');
const logger = require('../utils/logger');

function requestLogger(req, res, next) {
  const requestId =
    typeof req.headers['x-request-id'] === 'string'
      ? req.headers['x-request-id'].slice(0, 128)
      : randomUUID();
  req.requestId = requestId;
  res.setHeader('X-Request-ID', requestId);
  const startedAt = Date.now();

  res.on('finish', () => {
    logger.info('http_request', {
      requestId,
      method: req.method,
      path: req.originalUrl.split('?')[0],
      statusCode: res.statusCode,
      durationMs: Date.now() - startedAt,
    });
  });
  next();
}

module.exports = requestLogger;
