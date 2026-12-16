const bcrypt = require('bcryptjs');
const prisma = require('../../lib/prisma');
const AppError = require('../utils/AppError');

const userSelect = {
  id: true,
  email: true,
  name: true,
  role: true,
  createdAt: true,
  updatedAt: true,
};

async function register({ email, password, name }) {
  const passwordHash = await bcrypt.hash(password, 12);

  try {
    return await prisma.user.create({
      data: {
        email,
        name,
        passwordHash,
      },
      select: userSelect,
    });
  } catch (error) {
    if (error.code === 'P2002') {
      throw new AppError(409, 'EMAIL_EXISTS', 'An account with this email already exists.');
    }
    throw error;
  }
}

async function login({ email, password }) {
  const user = await prisma.user.findUnique({
    where: { email },
  });

  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password.');
  }

  const { passwordHash, ...safeUser } = user;
  return safeUser;
}

async function getById(id) {
  const user = await prisma.user.findUnique({
    where: { id },
    select: userSelect,
  });

  if (!user) {
    throw new AppError(404, 'USER_NOT_FOUND', 'User not found.');
  }
  return user;
}

async function updateById(id, { name }) {
  return prisma.user.update({
    where: { id },
    data: { name },
    select: userSelect,
  });
}

async function changePassword(id, { currentPassword, newPassword }) {
  const user = await prisma.user.findUnique({
    where: { id },
    select: { id: true, passwordHash: true },
  });
  if (!user || !(await bcrypt.compare(currentPassword, user.passwordHash))) {
    throw new AppError(401, 'INVALID_CURRENT_PASSWORD', 'The current password is incorrect.');
  }
  const passwordHash = await bcrypt.hash(newPassword, 12);
  await prisma.user.update({
    where: { id },
    data: { passwordHash },
    select: { id: true },
  });
}

module.exports = {
  register,
  login,
  getById,
  updateById,
  changePassword,
};
