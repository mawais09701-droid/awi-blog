const logger = require('../utils/logger');

function errorHandler(error, req, res, next) {
  if (res.headersSent) {
    return next(error);
  }

  if (error.code === 'P2025') {
    return res.status(404).json({
      success: false,
      error: { code: 'NOT_FOUND', message: 'Requested record not found.' },
    });
  }

  if (error.code === 'P2002') {
    return res.status(409).json({
      success: false,
      error: { code: 'CONFLICT', message: 'A record with this value already exists.' },
    });
  }

  if (error.code && String(error.code).startsWith('P')) {
    return res.status(500).json({
      success: false,
      error: { code: 'DATABASE_ERROR', message: 'A database error occurred.' },
    });
  }

  if (error.type === 'entity.too.large') {
    return res.status(413).json({
      success: false,
      error: { code: 'REQUEST_TOO_LARGE', message: 'Request body is too large.' },
    });
  }

  if (error.type === 'entity.parse.failed') {
    return res.status(400).json({
      success: false,
      error: { code: 'INVALID_JSON', message: 'Request body contains invalid JSON.' },
    });
  }

  const statusCode = error.statusCode || 500;
  if (statusCode >= 500) {
    logger.error('unexpected_error', {
      requestId: req.requestId,
      code: error.code,
      message: error.message,
    });
  }
  const response = {
    success: false,
    error: {
      code: error.code || 'INTERNAL_ERROR',
      message: statusCode === 500 ? 'An unexpected error occurred.' : error.message,
    },
  };

  if (error.details) {
    response.error.details = error.details;
  }

  res.status(statusCode).json(response);
}

module.exports = errorHandler;
