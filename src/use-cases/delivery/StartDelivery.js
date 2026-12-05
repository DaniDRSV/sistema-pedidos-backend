const AppError = require('../../domain/errors/AppError');
const { silentNotifier } = require('../../domain/ports/IOrderNotifier');
const { OrderState } = require('../../domain/entities/OrderStateMachine');

class StartDelivery {
  constructor({ orderRepository, orderNotifier = silentNotifier }) {
    this.orderRepository = orderRepository;
    this.orderNotifier = orderNotifier;
  }

  async execute({ orderId, deliveryId }) {
    const order = await this.orderRepository.findById(Number(orderId));
    if (!order) throw new AppError(`El pedido #${orderId} no fue encontrado.`, 404);
    if (!order.isAssignedTo(deliveryId)) {
      throw new AppError('Este pedido no está asignado al repartidor autenticado.', 403);
    }
    if (!order.acceptedAt) throw new AppError('Primero debes aceptar el pedido.', 409);
    if (order.status === OrderState.EN_PREPARACION) {
      throw new AppError('El pedido todavía está en preparación.', 409);
    }

    order.transitionTo(OrderState.EN_CAMINO);
    const updated = await this.orderRepository.updateStatus(order.id, order.status, {
      paymentStatus: order.paymentStatus,
      notes: order.notes
    });
    const response = updated.toResponse();
    this.orderNotifier.orderUpdated(response);
    return response;
  }
}

module.exports = StartDelivery;
