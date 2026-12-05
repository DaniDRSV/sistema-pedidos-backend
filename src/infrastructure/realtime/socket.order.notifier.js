const { IOrderNotifier } = require('../../domain/ports/IOrderNotifier');
const requestContext = require('../logging/requestContext');
const logger = require('../logging/logger');

class SocketOrderNotifier extends IOrderNotifier {
  constructor() {
    super();
    this.io = null;
  }

  attach(io) {
    this.io = io;
  }

  emit(event, order) {
    if (!this.io) return;

    const rooms = ['role:ADMIN', `user:${order.clientId}`];
    if (order.deliveryId) rooms.push(`user:${order.deliveryId}`);

    const correlationId = requestContext.get().correlationId;
    this.io.to(rooms).emit(event, { order, correlationId, sentAt: new Date().toISOString() });
    logger.info('Order event sent', { event, orderId: order.id, status: order.status, rooms });
  }

  orderCreated(order) {
    this.emit('order:created', order);
  }

  orderUpdated(order, previousDeliveryId) {
    this.emit('order:updated', order);
    if (previousDeliveryId && Number(previousDeliveryId) !== Number(order.deliveryId) && this.io) {
      this.io.to(`user:${previousDeliveryId}`).emit('order:updated', { order, sentAt: new Date().toISOString() });
    }
  }
}

module.exports = SocketOrderNotifier;
