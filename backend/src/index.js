const http = require('http');
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const env = require('./config/env');

const app = express();

// ---------------------------------------------------------------------------
// Middleware
// ---------------------------------------------------------------------------

// Security headers (CSP disabled — frontend handles its own CSP)
app.use(helmet({ contentSecurityPolicy: false }));

// CORS — allow requests from the configured frontend origin
app.use(
  cors({
    origin: env.FRONTEND_URL,
    credentials: true,
  })
);

// Body parsing
app.use(express.json({ limit: '10kb' }));

// Request logger
app.use((req, _res, next) => {
  const timestamp = new Date().toISOString();
  console.log(`[${timestamp}] ${req.method} ${req.originalUrl}`);
  next();
});

// ---------------------------------------------------------------------------
// Routes
// ---------------------------------------------------------------------------

app.use('/api/projects', require('./routes/projects'));
app.use('/api/skills', require('./routes/skills'));
app.use('/api/experience', require('./routes/experience'));
app.use('/api/contact', require('./routes/contact'));
app.use('/api/analytics', require('./routes/analytics'));
app.use('/api/visitors', require('./routes/visitors'));
app.use('/api/blog', require('./routes/blog'));
app.use('/api/telegram', require('./routes/telegram'));
app.use('/api/auth', require('./routes/auth'));

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', uptime: process.uptime() });
});

// ---------------------------------------------------------------------------
// Global error handler
// ---------------------------------------------------------------------------

// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
  const status = err.status || 500;
  const message = env.NODE_ENV === 'production' ? 'Internal server error' : err.message;

  console.error(`[Error] ${err.message}`);
  if (env.NODE_ENV !== 'production') {
    console.error(err.stack);
  }

  res.status(status).json({ error: message });
});

// ---------------------------------------------------------------------------
// Server + Socket.io
// ---------------------------------------------------------------------------

const server = http.createServer(app);

// Attach Socket.io
const { initSocket } = require('./websocket/socketServer');
initSocket(server, env);

server.listen(env.PORT, () => {
  console.log(`[RastamanOS] Server running on port ${env.PORT} (${env.NODE_ENV})`);
});

module.exports = { app, server };
