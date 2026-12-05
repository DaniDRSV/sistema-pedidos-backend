const requestContext = require('./requestContext');

const serializeError = (error) => {
  if (!(error instanceof Error)) return error;

  return {
    name: error.name,
    message: error.message,
    stack: error.stack
  };
};

const log = (level, message, fields = {}) => {
  const extraFields = Object.fromEntries(
    Object.entries(fields).map(([key, value]) => [key, serializeError(value)])
  );

  console.log(JSON.stringify({
    timestamp: new Date().toISOString(),
    level,
    message,
    correlationId: requestContext.get().correlationId,
    ...extraFields
  }));
};

module.exports = {
  info: (message, fields) => log('info', message, fields),
  warn: (message, fields) => log('warn', message, fields),
  error: (message, fields) => log('error', message, fields)
};
