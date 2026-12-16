const test = require('node:test');
const assert = require('node:assert/strict');

const createRateLimiter = require('../src/middleware/rateLimiter');

function createRequest(ip = '127.0.0.1', userId) {
  return {
    ip,
    socket: { remoteAddress: ip },
    userId,
  };
}

function createResponse() {
  const headers = new Map();
  return {
    headers,
    setHeader(name, value) {
      headers.set(name, String(value));
    },
  };
}

test('rate limiter rejects excess requests with the API error shape', (t) => {
  const limiter = createRateLimiter({
    windowMs: 60_000,
    max: 2,
    enabled: true,
  });
  const req = createRequest();

  for (let attempt = 1; attempt <= 2; attempt += 1) {
    let nextError;
    const res = createResponse();
    limiter(req, res, (error) => {
      nextError = error;
    });
    assert.equal(nextError, undefined);
  }

  let nextError;
  const res = createResponse();
  limiter(req, res, (error) => {
    nextError = error;
  });

  assert.equal(nextError.statusCode, 429);
  assert.equal(nextError.code, 'RATE_LIMIT_EXCEEDED');
  assert.equal(res.headers.get('Retry-After'), '60');
  assert.equal(res.headers.get('RateLimit-Limit'), '2');
  assert.equal(res.headers.get('RateLimit-Remaining'), '0');
});

test('rate limiter keeps authenticated users separate', () => {
  const limiter = createRateLimiter({
    windowMs: 60_000,
    max: 1,
    enabled: true,
  });

  const firstRes = createResponse();
  let firstError;
  limiter(createRequest('127.0.0.1', 'user-a'), firstRes, (error) => {
    firstError = error;
  });
  assert.equal(firstError, undefined);

  let secondError;
  limiter(createRequest('127.0.0.1', 'user-b'), createResponse(), (error) => {
    secondError = error;
  });
  assert.equal(secondError, undefined);

  const blockedError = { statusCode: null };
  limiter(createRequest('127.0.0.1', 'user-a'), createResponse(), (error) => {
    blockedError.statusCode = error.statusCode;
  });
  assert.equal(blockedError.statusCode, 429);
});

test('disabled rate limiter passes requests through', () => {
  const limiter = createRateLimiter({
    windowMs: 60_000,
    max: 1,
    enabled: false,
  });
  let nextCalled = false;

  limiter(createRequest(), createResponse(), () => {
    nextCalled = true;
  });

  assert.equal(nextCalled, true);
});
