const { randomUUID } = require('crypto');
const logger = require('../../logging/logger');
const requestContext = require('../../logging/requestContext');

const correlationMiddleware = (req, res, next) => {
  const correlationId = req.get('x-correlation-id') || randomUUID();
  const startedAt = Date.now();

  req.correlationId = correlationId;
  res.setHeader('x-correlation-id', correlationId);

  res.on('finish', () => {
    logger.info('Request completed', {
      method: req.method,
      route: req.originalUrl,
      status: res.statusCode,
      durationMs: Date.now() - startedAt,
      correlationId,
      userId: req.user?.id || null
    });
  });

  requestContext.run({ correlationId }, next);
};

module.exports = correlationMiddleware;
