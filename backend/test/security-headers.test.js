const test = require('node:test');
const assert = require('node:assert/strict');

process.env.JWT_SECRET = 'test-secret-that-is-at-least-32-characters';
process.env.JWT_EXPIRES_IN = '1h';
process.env.DATABASE_URL = 'postgresql://test:test@localhost:5432/test';
delete process.env.TRUSTED_PROXIES;

const app = require('../src/app');
const securityHeaders = require('../src/middleware/securityHeaders');

test('baseline security headers are present and X-Powered-By is hidden', async (t) => {
  const server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  t.after(() => server.close());

  const response = await fetch(`http://127.0.0.1:${server.address().port}/missing`);

  assert.equal(response.headers.get('x-powered-by'), null);
  assert.equal(response.headers.get('x-content-type-options'), 'nosniff');
  assert.equal(response.headers.get('x-frame-options'), 'DENY');
  assert.equal(
    response.headers.get('content-security-policy'),
    "default-src 'none'; frame-ancestors 'none'; base-uri 'none'",
  );
  assert.equal(response.headers.get('strict-transport-security'), null);
});

test('authentication and profile responses disable caching', async (t) => {
  const server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  t.after(() => server.close());
  const baseUrl = `http://127.0.0.1:${server.address().port}`;

  const login = await fetch(`${baseUrl}/api/v1/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: '{}',
  });
  assert.equal(login.headers.get('cache-control'), 'no-store');
  assert.equal(login.headers.get('pragma'), 'no-cache');
  assert.equal(login.headers.get('expires'), '0');

  const profile = await fetch(`${baseUrl}/api/v1/users/me`);
  assert.equal(profile.headers.get('cache-control'), 'no-store');
});

test('forwarded HTTPS is ignored without an explicit trusted proxy', async (t) => {
  const server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  t.after(() => server.close());

  const response = await fetch(`http://127.0.0.1:${server.address().port}/missing`, {
    headers: { 'X-Forwarded-Proto': 'https' },
  });

  assert.equal(response.headers.get('strict-transport-security'), null);
});

test('HSTS is added when the request is secure', () => {
  const headers = new Map();
  const req = { secure: true, url: '/api/v1/articles', originalUrl: '/api/v1/articles' };
  const res = {
    setHeader(name, value) {
      headers.set(name, value);
    },
  };
  let nextCalled = false;

  securityHeaders(req, res, () => {
    nextCalled = true;
  });

  assert.equal(nextCalled, true);
  assert.equal(
    headers.get('Strict-Transport-Security'),
    'max-age=31536000; includeSubDomains',
  );
});
