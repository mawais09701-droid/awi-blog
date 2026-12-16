const test = require('node:test');
const assert = require('node:assert/strict');
const bcrypt = require('bcryptjs');

process.env.JWT_SECRET = 'test-secret-that-is-at-least-32-characters';
process.env.JWT_EXPIRES_IN = '1h';
process.env.DATABASE_URL = 'postgresql://test:test@localhost:5432/test';

const prismaPath = require.resolve('../lib/prisma');
const users = new Map();

const mockPrisma = {
  user: {
    async create({ data, select }) {
      if ([...users.values()].some((user) => user.email === data.email)) {
        const error = new Error('duplicate');
        error.code = 'P2002';
        throw error;
      }

      const user = {
        id: `user-${users.size + 1}`,
        email: data.email,
        name: data.name,
        role: data.role ?? 'USER',
        passwordHash: data.passwordHash,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      users.set(user.id, user);

      if (select) {
        return Object.fromEntries(Object.keys(select).filter((key) => select[key]).map((key) => [key, user[key]]));
      }
      return user;
    },
    async findUnique({ where, select }) {
      const user = where.email
        ? [...users.values()].find((candidate) => candidate.email === where.email)
        : users.get(where.id);
      if (!user) return null;
      if (select) {
        return Object.fromEntries(Object.keys(select).filter((key) => select[key]).map((key) => [key, user[key]]));
      }
      return user;
    },
    async update({ where, data, select }) {
      const user = users.get(where.id);
      if (!user) {
        const error = new Error('missing');
        error.code = 'P2025';
        throw error;
      }
      Object.assign(user, data, { updatedAt: new Date() });
      return Object.fromEntries(Object.keys(select).filter((key) => select[key]).map((key) => [key, user[key]]));
    },
  },
  async $disconnect() {},
};

require.cache[prismaPath] = {
  id: prismaPath,
  filename: prismaPath,
  loaded: true,
  exports: mockPrisma,
};

const app = require('../src/app');

test.before(async () => {
  users.clear();
});

async function request(baseUrl, method, path, body, token) {
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;

  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return { status: response.status, body: await response.json() };
}

test('registration, duplicate email, login, profile access, and password exclusion', async (t) => {
  const server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  t.after(() => server.close());
  const baseUrl = `http://127.0.0.1:${server.address().port}`;

  const registered = await request(baseUrl, 'POST', '/api/v1/auth/register', {
    email: 'Reader@example.com',
    password: 'securepass',
    name: 'Reader',
  });
  assert.equal(registered.status, 201);
  assert.equal(registered.body.data.user.email, 'reader@example.com');
  assert.equal(registered.body.data.user.role, 'USER');
  assert.equal('passwordHash' in registered.body.data.user, false);

  const unexpectedRegistrationField = await request(baseUrl, 'POST', '/api/v1/auth/register', {
    email: 'unexpected@example.com',
    password: 'securepass',
    role: 'AUTHOR_SECRET_VALUE',
  });
  assert.equal(unexpectedRegistrationField.status, 400);
  assert.equal(unexpectedRegistrationField.body.error.code, 'VALIDATION_ERROR');
  assert.ok(Array.isArray(unexpectedRegistrationField.body.error.details));
  assert.ok(
    unexpectedRegistrationField.body.error.details.some((detail) =>
      detail.fields?.some((field) => field.path === 'role'),
    ),
  );
  assert.equal(JSON.stringify(unexpectedRegistrationField.body).includes('AUTHOR_SECRET_VALUE'), false);

  const invalidEmail = await request(baseUrl, 'POST', '/api/v1/auth/register', {
    email: 'not-an-email',
    password: 'securepass',
  });
  assert.equal(invalidEmail.status, 400);
  assert.equal(invalidEmail.body.error.code, 'VALIDATION_ERROR');

  const duplicate = await request(baseUrl, 'POST', '/api/v1/auth/register', {
    email: 'reader@example.com',
    password: 'securepass',
  });
  assert.equal(duplicate.status, 409);
  assert.equal(duplicate.body.error.code, 'EMAIL_EXISTS');

  const login = await request(baseUrl, 'POST', '/api/v1/auth/login', {
    email: 'reader@example.com',
    password: 'securepass',
  });
  assert.equal(login.status, 200);
  assert.ok(login.body.data.token);
  assert.equal(login.body.data.user.role, 'USER');
  assert.equal('passwordHash' in login.body.data.user, false);

  const badLogin = await request(baseUrl, 'POST', '/api/v1/auth/login', {
    email: 'reader@example.com',
    password: 'wrongpass',
  });
  assert.equal(badLogin.status, 401);

  const me = await request(baseUrl, 'GET', '/api/v1/users/me', undefined, login.body.data.token);
  assert.equal(me.status, 200);
  assert.equal(me.body.data.user.email, 'reader@example.com');
  assert.equal('passwordHash' in me.body.data.user, false);

  const unexpectedProfileField = await request(
    baseUrl,
    'PATCH',
    '/api/v1/users/me',
    { name: 'Updated Reader', role: 'AUTHOR' },
    login.body.data.token,
  );
  assert.equal(unexpectedProfileField.status, 400);
  assert.equal(unexpectedProfileField.body.error.code, 'VALIDATION_ERROR');

  const updated = await request(baseUrl, 'PATCH', '/api/v1/users/me', { name: 'Updated Reader' }, login.body.data.token);
  assert.equal(updated.status, 200);
  assert.equal(updated.body.data.user.name, 'Updated Reader');

  const wrongCurrentPassword = await request(
    baseUrl,
    'PUT',
    '/api/v1/users/me/password',
    { currentPassword: 'wrongpass', newPassword: 'newsecurepass' },
    login.body.data.token,
  );
  assert.equal(wrongCurrentPassword.status, 401);
  assert.equal(wrongCurrentPassword.body.error.code, 'INVALID_CURRENT_PASSWORD');

  const changedPassword = await request(
    baseUrl,
    'PUT',
    '/api/v1/users/me/password',
    { currentPassword: 'securepass', newPassword: 'newsecurepass' },
    login.body.data.token,
  );
  assert.equal(changedPassword.status, 200);
  assert.equal(changedPassword.body.data.message, 'Password changed.');

  const relogin = await request(baseUrl, 'POST', '/api/v1/auth/login', {
    email: 'reader@example.com',
    password: 'newsecurepass',
  });
  assert.equal(relogin.status, 200);

  const unauthorized = await request(baseUrl, 'GET', '/api/v1/users/me');
  assert.equal(unauthorized.status, 401);

  const unversioned = await request(baseUrl, 'POST', '/api/auth/register', {
    email: 'legacy@example.com',
    password: 'securepass',
  });
  assert.equal(unversioned.status, 404);
  assert.equal(unversioned.body.error.code, 'NOT_FOUND');
});
