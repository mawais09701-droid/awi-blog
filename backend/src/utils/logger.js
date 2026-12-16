const config = require('../config/env');

const levels = { debug: 10, info: 20, warn: 30, error: 40 };
const threshold = levels[config.logLevel] || levels.info;

function write(level, message, fields = {}) {
  if (levels[level] < threshold) return;
  const event = { level, message, timestamp: new Date().toISOString(), ...fields };
  const line =
    config.logLevel === 'debug' || process.env.NODE_ENV !== 'production'
      ? `${event.timestamp} ${level.toUpperCase()} ${message}${Object.keys(fields).length ? ` ${JSON.stringify(fields)}` : ''}`
      : JSON.stringify(event);
  if (level === 'error') {
    console.error(line);
  } else {
    console.log(line);
  }
}

module.exports = {
  debug: (message, fields) => write('debug', message, fields),
  info: (message, fields) => write('info', message, fields),
  warn: (message, fields) => write('warn', message, fields),
  error: (message, fields) => write('error', message, fields),
};
