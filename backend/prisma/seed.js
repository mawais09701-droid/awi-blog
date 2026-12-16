require('dotenv').config();

const bcrypt = require('bcryptjs');
const prisma = require('../lib/prisma');

async function seedAuthor() {
  const email = process.env.AUTHOR_EMAIL?.trim().toLowerCase();
  const password = process.env.AUTHOR_PASSWORD;
  const name = process.env.AUTHOR_NAME?.trim() || null;

  if (!email || !password) {
    throw new Error('Set AUTHOR_EMAIL and AUTHOR_PASSWORD in .env before seeding.');
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const authorData = {
    passwordHash,
    role: 'AUTHOR',
  };

  if (name) {
    authorData.name = name;
  }

  await prisma.user.upsert({
    where: { email },
    update: authorData,
    create: {
      email,
      name,
      ...authorData,
    },
  });

  console.info('Author account seeded successfully.');
}

seedAuthor()
  .catch((error) => {
    console.error(`Author seed failed: ${error.message}`);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
