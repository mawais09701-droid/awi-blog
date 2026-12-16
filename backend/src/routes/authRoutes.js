const express = require('express');
const authController = require('../controllers/authController');
const authValidators = require('../validators/authValidators');
const config = require('../config/env');
const createRateLimiter = require('../middleware/rateLimiter');

const router = express.Router();

const registerLimiter = createRateLimiter({
  windowMs: config.rateLimitAuthWindowMs,
  max: config.rateLimitRegisterMax,
  enabled: config.rateLimitEnabled,
  message: 'Too many registration attempts. Please try again later.',
});

const loginLimiter = createRateLimiter({
  windowMs: config.rateLimitAuthWindowMs,
  max: config.rateLimitLoginMax,
  enabled: config.rateLimitEnabled,
  message: 'Too many login attempts. Please try again later.',
});

router.post('/register', registerLimiter, ...authValidators.register, authController.register);
router.post('/login', loginLimiter, ...authValidators.login, authController.login);

module.exports = router;
