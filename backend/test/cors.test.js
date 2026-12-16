const test = require('node:test');
const assert = require('node:assert/strict');

process.env.JWT_SECRET = 'test-secret-that-is-at-least-32-characters';
process.env.JWT_EXPIRES_IN = '1h';
process.env.DATABASE_URL = 'postgresql://test:test@localhost:5432/test';
process.env.CORS_ALLOWED_ORIGINS = 'https://allowed.example';
process.env.RATE_LIMIT_ENABLED = 'false';

const app = require('../src/app');

async function startServer() {
  const server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  return server;
}

test('CORS handles origin-free, allowed, and disallowed preflight requests', async (t) => {
  const server = await startServer();
  t.after(() => server.close());
  const baseUrl = `http://127.0.0.1:${server.address().port}`;

  const originFree = await fetch(`${baseUrl}/api/v1/auth/login`, { method: 'OPTIONS' });
  assert.equal(originFree.status, 204);
  assert.equal(originFree.headers.get('access-control-allow-origin'), null);

  const allowed = await fetch(`${baseUrl}/api/v1/auth/login`, {
    method: 'OPTIONS',
    headers: { Origin: 'https://allowed.example' },
  });
  assert.equal(allowed.status, 204);
  assert.equal(allowed.headers.get('access-control-allow-origin'), 'https://allowed.example');

  const disallowed = await fetch(`${baseUrl}/api/v1/auth/login`, {
    method: 'OPTIONS',
    headers: { Origin: 'https://disallowed.example' },
  });
  assert.equal(disallowed.status, 403);
  const body = await disallowed.json();
  assert.equal(body.error.code, 'CORS_ORIGIN_NOT_ALLOWED');
});
