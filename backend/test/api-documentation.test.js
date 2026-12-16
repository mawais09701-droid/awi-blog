const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const specPath = path.join(__dirname, '..', 'docs', 'openapi.json');

test('OpenAPI document covers every implemented route and expected validation fields', () => {
  const spec = JSON.parse(fs.readFileSync(specPath, 'utf8'));

  assert.equal(spec.openapi, '3.1.0');
  assert.equal(spec.components.securitySchemes.bearerAuth.scheme, 'bearer');

  const expectedPaths = [
    '/',
    '/api/v1/auth/register',
    '/api/v1/auth/login',
    '/api/v1/users/me',
    '/api/v1/users/me/password',
    '/api/v1/articles',
    '/api/v1/articles/{slug}',
    '/api/v1/articles/{id}',
    '/api/v1/articles/{slug}/comments',
    '/api/v1/articles/{slug}/comments/{commentId}',
    '/api/v1/articles/{slug}/like',
  ];

  for (const routePath of expectedPaths) {
    assert.ok(spec.paths[routePath], `Missing documented path: ${routePath}`);
  }

  assert.deepEqual(Object.keys(spec.paths['/']), ['get']);
  assert.deepEqual(Object.keys(spec.paths['/api/v1/auth/register']), ['post']);
  assert.deepEqual(Object.keys(spec.paths['/api/v1/auth/login']), ['post']);
  assert.deepEqual(Object.keys(spec.paths['/api/v1/users/me']).sort(), ['get', 'patch']);
  assert.deepEqual(Object.keys(spec.paths['/api/v1/users/me/password']), ['put']);
  assert.deepEqual(Object.keys(spec.paths['/api/v1/articles']).sort(), ['get', 'post']);
  assert.deepEqual(Object.keys(spec.paths['/api/v1/articles/{slug}']), ['get']);
  assert.deepEqual(Object.keys(spec.paths['/api/v1/articles/{id}']).sort(), ['delete', 'patch']);
  assert.deepEqual(Object.keys(spec.paths['/api/v1/articles/{slug}/comments']).sort(), ['get', 'post']);
  assert.deepEqual(Object.keys(spec.paths['/api/v1/articles/{slug}/comments/{commentId}']), ['delete']);
  assert.deepEqual(Object.keys(spec.paths['/api/v1/articles/{slug}/like']).sort(), ['delete', 'put']);

  const schemas =
    spec.paths['/api/v1/auth/register'].post.requestBody.content['application/json'].schema;
  assert.deepEqual(schemas.required, ['email', 'password']);
  assert.equal(schemas.additionalProperties, false);

  const articleCreate =
    spec.paths['/api/v1/articles'].post.requestBody.content['application/json'].schema;
  assert.deepEqual(articleCreate.required, ['title', 'content']);
  assert.equal(articleCreate.additionalProperties, false);

  const commentCreate =
    spec.paths['/api/v1/articles/{slug}/comments'].post.requestBody.content['application/json'].schema;
  assert.deepEqual(commentCreate.required, ['content']);
  assert.equal(commentCreate.additionalProperties, false);

  const articleUpdate =
    spec.paths['/api/v1/articles/{id}'].patch.requestBody.content['application/json'].schema;
  assert.equal(articleUpdate.additionalProperties, false);
  assert.equal(articleUpdate.minProperties, 1);

  const forbiddenPaths = [
    ['/api/v1/articles', 'post'],
    ['/api/v1/articles/{id}', 'patch'],
    ['/api/v1/articles/{id}', 'delete'],
  ];
  for (const [routePath, method] of forbiddenPaths) {
    assert.ok(spec.paths[routePath][method].responses['403']);
  }
});
