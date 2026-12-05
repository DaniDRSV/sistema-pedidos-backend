const AppError = require('../../domain/errors/AppError');
const { silentNotifier } = require('../../domain/ports/IOrderNotifier');
const { OrderState } = require('../../domain/entities/OrderStateMachine');

class UpdateOrderStatus {
  constructor({ orderRepository, orderNotifier = silentNotifier }) {
    this.orderRepository = orderRepository;
    this.orderNotifier = orderNotifier;
  }

  async execute({ orderId, status, reason }) {
    if (!status) {
      throw new AppError("El campo 'status' es obligatorio.", 400);
    }

    const order = await this.orderRepository.findById(orderId);
    if (!order) {
      throw new AppError(`El pedido #${orderId} no fue encontrado.`, 404);
    }

    const target = String(status).trim().toUpperCase();
    if (target === OrderState.CANCELADO) {
      order.cancel(reason);
    } else {
      order.transitionTo(target);
    }

    const updatedOrder = await this.orderRepository.updateStatus(orderId, order.status, {
      paymentStatus: order.paymentStatus,
      notes: order.notes
    });

    const response = updatedOrder.toResponse();
    this.orderNotifier.orderUpdated(response);
    return response;
  }
}

module.exports = UpdateOrderStatus;
