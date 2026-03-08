const winston = require('winston');
const path = require('path');

const { combine, timestamp, printf, colorize } = winston.format;

/**
 * Custom log format: [timestamp] METHOD /path STATUS ms
 */
const logFormat = printf(({ timestamp: ts, level, message }) => {
  return `[${ts}] ${level}: ${message}`;
});

/**
 * Configure transports: Console always, File in production.
 */
const transports = [
  new winston.transports.Console({
    format: combine(colorize(), logFormat),
  }),
];

if (process.env.NODE_ENV === 'production') {
  const logsDir = path.resolve(__dirname, '../../../logs');

  transports.push(
    new winston.transports.File({
      filename: path.join(logsDir, 'app.log'),
      format: combine(logFormat),
      maxsize: 5 * 1024 * 1024,
      maxFiles: 5,
    })
  );
}

/**
 * Winston logger instance.
 */
const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: combine(timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }), logFormat),
  transports,
});

/**
 * Express middleware that logs every incoming request.
 */
function requestLogger(req, res, next) {
  const start = Date.now();

  res.on('finish', () => {
    const duration = Date.now() - start;
    const message = `${req.method} ${req.originalUrl} ${res.statusCode} ${duration}ms`;

    if (res.statusCode >= 500) {
      logger.error(message);
    } else if (res.statusCode >= 400) {
      logger.warn(message);
    } else {
      logger.info(message);
    }
  });

  next();
}

module.exports = { logger, requestLogger };
