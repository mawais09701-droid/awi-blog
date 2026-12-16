const express = require('express');
const prisma = require('../../lib/prisma');
const AppError = require('../utils/AppError');

const router = express.Router();

router.get('/live', (req, res) => {
  res.status(200).json({ success: true, data: { status: 'live' } });
});

router.get('/ready', async (req, res, next) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.status(200).json({ success: true, data: { status: 'ready' } });
  } catch (error) {
    next(new AppError(503, 'SERVICE_UNAVAILABLE', 'Database is not ready.'));
  }
});

module.exports = router;
