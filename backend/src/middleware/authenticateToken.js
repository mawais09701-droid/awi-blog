const jwt = require('jsonwebtoken');
const config = require('../config/env');
const prisma = require('../../lib/prisma');
const AppError = require('../utils/AppError');

async function authenticate(req, next, optional) {
  const authorization = req.headers.authorization;

  if (!authorization || !authorization.startsWith('Bearer ')) {
    if (optional && !authorization) {
      return next();
    }
    return next(new AppError(401, 'UNAUTHORIZED', 'Bearer authentication is required.'));
  }

  const token = authorization.slice('Bearer '.length).trim();
  let payload;

  try {
    payload = jwt.verify(token, config.jwtSecret);
  } catch (error) {
    return next(new AppError(401, 'UNAUTHORIZED', 'Invalid or expired authentication token.'));
  }

  if (!payload || typeof payload !== 'object' || typeof payload.sub !== 'string' || !payload.sub) {
    return next(new AppError(401, 'UNAUTHORIZED', 'Invalid authentication token.'));
  }

  try {
    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
      select: { id: true, role: true },
    });

    if (!user) {
      return next(new AppError(401, 'UNAUTHORIZED', 'Invalid authentication token.'));
    }

    req.userId = user.id;
    req.user = user;
    return next();
  } catch (error) {
    return next(error);
  }
}

function authenticateToken(req, res, next) {
  return authenticate(req, next, false);
}

function optionalAuthenticateToken(req, res, next) {
  return authenticate(req, next, true);
}

module.exports = authenticateToken;
module.exports.optional = optionalAuthenticateToken;
