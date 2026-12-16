const test = require('node:test');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');

const testDatabaseUrl = process.env.TEST_DATABASE_URL;

test('real PostgreSQL Prisma behavior', { skip: !testDatabaseUrl }, async (t) => {
  process.env.DATABASE_URL = testDatabaseUrl;
  process.env.JWT_SECRET = 'test-secret-that-is-at-least-32-characters';

  const reset = spawnSync(
    './node_modules/.bin/prisma',
    ['migrate', 'reset', '--force', '--skip-seed'],
    {
      cwd: process.cwd(),
      env: { ...process.env, DATABASE_URL: testDatabaseUrl },
      encoding: 'utf8',
    },
  );
  assert.equal(reset.status, 0, reset.stderr || reset.stdout);

  const prisma = require('../lib/prisma');
  t.after(async () => {
    await prisma.user.deleteMany();
    await prisma.$disconnect();
  });

  const author = await prisma.user.create({
    data: {
      email: 'postgres-author@example.com',
      passwordHash: 'test-password-hash',
      role: 'AUTHOR',
    },
  });
  const reader = await prisma.user.create({
    data: {
      email: 'postgres-reader@example.com',
      passwordHash: 'test-password-hash',
      role: 'USER',
    },
  });

  await assert.rejects(
    prisma.user.create({
      data: {
        email: author.email,
        passwordHash: 'duplicate',
        role: 'USER',
      },
    }),
    (error) => error.code === 'P2002',
  );

  const article = await prisma.article.create({
    data: {
      title: 'Postgres Article',
      slug: 'postgres-article',
      content: 'Database integration content.',
      published: true,
      authorId: author.id,
    },
  });

  await assert.rejects(
    prisma.article.create({
      data: {
        title: 'Duplicate',
        slug: article.slug,
        content: 'Duplicate slug.',
        published: true,
        authorId: author.id,
      },
    }),
    (error) => error.code === 'P2002',
  );

  await prisma.like.create({
    data: { userId: reader.id, articleId: article.id },
  });
  await assert.rejects(
    prisma.like.create({
      data: { userId: reader.id, articleId: article.id },
    }),
    (error) => error.code === 'P2002',
  );

  const comment = await prisma.comment.create({
    data: {
      content: 'Cascade comment',
      userId: reader.id,
      articleId: article.id,
    },
  });
  await assert.rejects(
    prisma.user.delete({ where: { id: author.id } }),
    (error) => error.code === 'P2003',
  );

  await prisma.article.delete({ where: { id: article.id } });
  assert.equal(await prisma.comment.findUnique({ where: { id: comment.id } }), null);
  assert.deepEqual(
    await prisma.like.findMany({ where: { articleId: article.id } }),
    [],
  );
  await prisma.user.delete({ where: { id: author.id } }).catch((error) => {
    throw error;
  });
});
