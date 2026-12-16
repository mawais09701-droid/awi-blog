const AppError = require('../utils/AppError');

const stores = new Map();

function getClientIp(req) {
  if (typeof req.ip === 'string' && req.ip) {
    return req.ip;
  }

  return req.socket?.remoteAddress || 'unknown';
}

function defaultKey(req) {
  if (req.userId) {
    return `user:${req.userId}`;
  }
  return `ip:${getClientIp(req)}`;
}

function createRateLimiter({
  windowMs,
  max,
  enabled = true,
  keyGenerator = defaultKey,
  message = 'Too many requests. Please try again later.',
}) {
  if (!Number.isInteger(windowMs) || windowMs < 1) {
    throw new Error('Rate-limit windowMs must be a positive integer.');
  }

  if (!Number.isInteger(max) || max < 1) {
    throw new Error('Rate-limit max must be a positive integer.');
  }

  const store = new Map();
  const storeId = `${Date.now()}:${Math.random()}`;
  stores.set(storeId, store);

  let requestCount = 0;

  return function rateLimiter(req, res, next) {
    if (!enabled) {
      return next();
    }

    const now = Date.now();
    const key = keyGenerator(req);
    let entry = store.get(key);

    if (!entry || entry.resetAt <= now) {
      entry = { count: 0, resetAt: now + windowMs };
      store.set(key, entry);
    }

    entry.count += 1;
    requestCount += 1;

    if (requestCount % 1000 === 0) {
      for (const [storedKey, storedEntry] of store.entries()) {
        if (storedEntry.resetAt <= now) {
          store.delete(storedKey);
        }
      }
    }

    const remaining = Math.max(0, max - entry.count);
    const resetSeconds = Math.ceil((entry.resetAt - now) / 1000);
    res.setHeader('RateLimit-Limit', String(max));
    res.setHeader('RateLimit-Remaining', String(remaining));
    res.setHeader('RateLimit-Reset', String(resetSeconds));

    if (entry.count > max) {
      res.setHeader('Retry-After', String(resetSeconds));
      return next(new AppError(429, 'RATE_LIMIT_EXCEEDED', message, {
        retryAfterSeconds: resetSeconds,
      }));
    }

    return next();
  };
}

function resetRateLimitStores() {
  for (const store of stores.values()) {
    store.clear();
  }
}

module.exports = createRateLimiter;
module.exports.createRateLimiter = createRateLimiter;
module.exports.resetRateLimitStores = resetRateLimitStores;
module.exports.defaultKey = defaultKey;
