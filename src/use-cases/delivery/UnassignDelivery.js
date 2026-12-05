const AppError = require('../../domain/errors/AppError');
const { silentNotifier } = require('../../domain/ports/IOrderNotifier');
const { OrderState } = require('../../domain/entities/OrderStateMachine');

class UnassignDelivery {
  constructor({ orderRepository, orderNotifier = silentNotifier }) {
    this.orderRepository = orderRepository;
    this.orderNotifier = orderNotifier;
  }

  async execute({ orderId, requester }) {
    const order = await this.orderRepository.findById(Number(orderId));
    if (!order) throw new AppError(`El pedido #${orderId} no fue encontrado.`, 404);
    if (!order.deliveryId) throw new AppError('El pedido no tiene un repartidor asignado.', 409);
    if (order.status === OrderState.EN_CAMINO || order.isTerminal()) {
      throw new AppError('No se puede desasignar un pedido que ya salió a reparto o finalizó.', 409);
    }
    if (requester.role !== 'ADMIN' && Number(order.deliveryId) !== Number(requester.id)) {
      throw new AppError('No puede desasignar el repartidor de este pedido.', 403);
    }

    const updated = await this.orderRepository.clearDeliveryAssignment(order.id);
    const response = updated.toResponse();
    this.orderNotifier.orderUpdated(response, order.deliveryId);
    return response;
  }
}

module.exports = UnassignDelivery;
