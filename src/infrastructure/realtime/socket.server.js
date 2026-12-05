const { randomUUID } = require('crypto');
const { Server } = require('socket.io');
const logger = require('../logging/logger');

const createSocketServer = (httpServer, tokenService) => {
  const io = new Server(httpServer, {
    cors: { origin: '*', allowedHeaders: ['x-correlation-id'] }
  });

  io.use((socket, next) => {
    const { token, correlationId } = socket.handshake.auth || {};
    socket.data.correlationId = correlationId || socket.handshake.headers['x-correlation-id'] || randomUUID();

    try {
      const payload = tokenService.verifyToken(token);
      socket.data.user = { id: payload.id, role: payload.role };
      return next();
    } catch {
      logger.warn('Socket rejected', { correlationId: socket.data.correlationId });
      return next(new Error('Token de autenticación inválido.'));
    }
  });

  io.on('connection', (socket) => {
    const { user, correlationId } = socket.data;
    socket.join(`user:${user.id}`);
    socket.join(`role:${user.role}`);
    logger.info('Socket connected', { correlationId, userId: user.id, role: user.role });

    socket.on('disconnect', (reason) => {
      logger.info('Socket disconnected', { correlationId, userId: user.id, reason });
    });
  });

  return io;
};

module.exports = createSocketServer;
