const config = require('../config/env');

const allowedOrigins = new Set(config.corsAllowedOrigins);

function cors(req, res, next) {
  const origin = req.headers.origin;
  const isAllowedOrigin = !origin || allowedOrigins.has(origin);

  if (origin && isAllowedOrigin) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PATCH,PUT,DELETE,OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Authorization,Content-Type');
  }

  if (req.method === 'OPTIONS') {
    if (!origin) {
      return res.status(204).end();
    }
    if (isAllowedOrigin) {
      return res.status(204).end();
    }
    return res.status(403).json({
      success: false,
      error: { code: 'CORS_ORIGIN_NOT_ALLOWED', message: 'The request origin is not allowed.' },
    });
  }
  return next();
}

module.exports = cors;
