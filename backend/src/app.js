const express = require('express');
const config = require('./config/env');
const authRoutes = require('./routes/authRoutes');
const userRoutes = require('./routes/userRoutes');
const articleRoutes = require('./routes/articleRoutes');
const errorHandler = require('./middleware/errorHandler');
const securityHeaders = require('./middleware/securityHeaders');
const cors = require('./middleware/cors');
const requestLogger = require('./middleware/requestLogger');
const healthRoutes = require('./routes/healthRoutes');
const authenticateToken = require('./middleware/authenticateToken');
const articleController = require('./controllers/articleController');
const createRateLimiter = require('./middleware/rateLimiter');

const app = express();

app.disable('x-powered-by');
app.set(
  'trust proxy',
  config.trustedProxies.length > 0 ? config.trustedProxies : false,
);

app.use(securityHeaders);
app.use(cors);
app.use(requestLogger);
app.use(express.json({ limit: config.jsonBodyLimit }));
app.use('/health', healthRoutes);
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/users', userRoutes);
app.use('/api/v1/articles', articleRoutes);
app.get(
  '/',
  authenticateToken.optional,
  createRateLimiter({
    windowMs: config.rateLimitPublicWindowMs,
    max: config.rateLimitPublicMax,
    enabled: config.rateLimitEnabled,
    message: 'Too many public API requests. Please try again later.',
  }),
  articleController.listAll,
);

app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: { code: 'NOT_FOUND', message: 'Route not found.' },
  });
});

app.use(errorHandler);

module.exports = app;
