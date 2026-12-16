const path = require('path');

require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });

const port = Number.parseInt(process.env.PORT || '3000', 10);
const jwtExpiresIn = process.env.JWT_EXPIRES_IN || '1d';
const trustedProxies = (process.env.TRUSTED_PROXIES || '')
  .split(',')
  .map((proxy) => proxy.trim())
  .filter(Boolean);
const corsOrigins = (process.env.CORS_ALLOWED_ORIGINS || '')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

function readPositiveInteger(name, fallback) {
  const rawValue = process.env[name];
  if (rawValue === undefined || rawValue === '') {
    return fallback;
  }

  const value = Number.parseInt(rawValue, 10);
  if (!Number.isInteger(value) || value < 1) {
    throw new Error(`${name} must be a positive integer.`);
  }
  return value;
}

function readBoolean(name, fallback) {
  const rawValue = process.env[name];
  if (rawValue === undefined || rawValue === '') {
    return fallback;
  }

  if (!['true', 'false'].includes(rawValue.toLowerCase())) {
    throw new Error(`${name} must be true or false.`);
  }
  return rawValue.toLowerCase() === 'true';
}

const defaultRateLimitEnabled =
  process.env.NODE_ENV !== 'test' &&
  process.env.RATE_LIMIT_DISABLED?.toLowerCase() !== 'true';
const configuredRateLimitEnabled = readBoolean(
  'RATE_LIMIT_ENABLED',
  defaultRateLimitEnabled,
);
const rateLimitEnabled =
  configuredRateLimitEnabled &&
  process.env.RATE_LIMIT_DISABLED?.toLowerCase() !== 'true';

function validateEnvironment() {
  if (!process.env.DATABASE_URL) {
    throw new Error('DATABASE_URL must be set.');
  }

  if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET must be set.');
  }

  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('PORT must be a valid port number.');
  }

  if (!jwtExpiresIn.trim()) {
    throw new Error('JWT_EXPIRES_IN must not be empty.');
  }

  const rateLimitAuthWindowMs = readPositiveInteger(
    'RATE_LIMIT_AUTH_WINDOW_MS',
    readPositiveInteger('RATE_LIMIT_WINDOW_MS', 15 * 60 * 1000),
  );
  const rateLimitEngagementWindowMs = readPositiveInteger(
    'RATE_LIMIT_ENGAGEMENT_WINDOW_MS',
    readPositiveInteger('RATE_LIMIT_WINDOW_MS', 10 * 60 * 1000),
  );
  const rateLimitPublicWindowMs = readPositiveInteger(
    'RATE_LIMIT_PUBLIC_WINDOW_MS',
    readPositiveInteger('RATE_LIMIT_WINDOW_MS', 10 * 60 * 1000),
  );

  const rateLimitConfig = {
    enabled: rateLimitEnabled,
    authWindowMs: rateLimitAuthWindowMs,
    authMax: readPositiveInteger('RATE_LIMIT_AUTH_MAX', 10),
    registerMax: readPositiveInteger(
      'RATE_LIMIT_REGISTER_MAX',
      readPositiveInteger(
        'RATE_LIMIT_REGISTRATION_MAX',
        readPositiveInteger('RATE_LIMIT_AUTH_MAX', 5),
      ),
    ),
    loginMax: readPositiveInteger(
      'RATE_LIMIT_LOGIN_MAX',
      readPositiveInteger('RATE_LIMIT_AUTH_MAX', 5),
    ),
    engagementWindowMs: rateLimitEngagementWindowMs,
    engagementMax: readPositiveInteger(
      'RATE_LIMIT_ENGAGEMENT_MAX',
      readPositiveInteger(
        'RATE_LIMIT_COMMENT_MAX',
        readPositiveInteger('RATE_LIMIT_LIKE_MAX', 30),
      ),
    ),
    publicWindowMs: rateLimitPublicWindowMs,
    publicMax: readPositiveInteger('RATE_LIMIT_PUBLIC_MAX', 100),
  };

  return {
    databaseUrl: process.env.DATABASE_URL,
    port,
    jwtSecret: process.env.JWT_SECRET,
    jwtExpiresIn,
    trustedProxies,
    corsAllowedOrigins: corsOrigins,
    jsonBodyLimit: process.env.JSON_BODY_LIMIT || '100kb',
    logLevel: (process.env.LOG_LEVEL || 'info').toLowerCase(),
    shutdownTimeoutMs: readPositiveInteger('SHUTDOWN_TIMEOUT_MS', 10000),
    startupDatabaseRetries: readPositiveInteger('STARTUP_DATABASE_RETRIES', 5),
    startupDatabaseRetryMs: readPositiveInteger('STARTUP_DATABASE_RETRY_MS', 1000),
    rateLimit: rateLimitConfig,
    rateLimitEnabled: rateLimitConfig.enabled,
    rateLimitAuthWindowMs: rateLimitConfig.authWindowMs,
    rateLimitAuthMax: rateLimitConfig.authMax,
    rateLimitRegisterMax: rateLimitConfig.registerMax,
    rateLimitLoginMax: rateLimitConfig.loginMax,
    rateLimitEngagementWindowMs: rateLimitConfig.engagementWindowMs,
    rateLimitEngagementMax: rateLimitConfig.engagementMax,
    rateLimitPublicWindowMs: rateLimitConfig.publicWindowMs,
    rateLimitPublicMax: rateLimitConfig.publicMax,
  };
}

module.exports = validateEnvironment();
