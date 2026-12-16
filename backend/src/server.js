const config = require('./config/env');
const app = require('./app');
const prisma = require('../lib/prisma');
const logger = require('./utils/logger');

let server;
let shuttingDown = false;

async function waitForDatabase() {
  for (let attempt = 1; attempt <= config.startupDatabaseRetries; attempt += 1) {
    try {
      await prisma.$queryRaw`SELECT 1`;
      return;
    } catch (error) {
      if (attempt === config.startupDatabaseRetries) {
        throw error;
      }
      logger.warn('database_not_ready', {
        attempt,
        retriesRemaining: config.startupDatabaseRetries - attempt,
      });
      await new Promise((resolve) => setTimeout(resolve, config.startupDatabaseRetryMs));
    }
  }
}

async function shutdown(signal) {
  if (shuttingDown) return;
  shuttingDown = true;
  let forceTimer;
  forceTimer = setTimeout(async () => {
    logger.error('shutdown_timeout', { signal, timeoutMs: config.shutdownTimeoutMs });
    await prisma.$disconnect().catch(() => {});
    process.exit(1);
  }, config.shutdownTimeoutMs);

  server.close(async () => {
    clearTimeout(forceTimer);
    await prisma.$disconnect();
    logger.info('server_shutdown', { signal });
    process.exit(0);
  });
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

async function start() {
  try {
    await waitForDatabase();
    server = app.listen(config.port, () => {
      logger.info('server_started', { port: config.port });
    });
  } catch (error) {
    logger.error('server_start_failed', {
      code: error.code,
      message: error.message,
    });
    await prisma.$disconnect().catch(() => {});
    process.exit(1);
  }
}

start();
