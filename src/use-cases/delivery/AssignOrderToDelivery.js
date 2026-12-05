const AppError = require('../../domain/errors/AppError');
const { silentNotifier } = require('../../domain/ports/IOrderNotifier');
const { OrderState } = require('../../domain/entities/OrderStateMachine');

const ASSIGNABLE_STATES = [OrderState.EN_PREPARACION, OrderState.LISTO_PARA_DESPACHO];

class AssignOrderToDelivery {
  constructor({ orderRepository, userRepository, orderNotifier = silentNotifier }) {
    this.orderRepository = orderRepository;
    this.userRepository = userRepository;
    this.orderNotifier = orderNotifier;
  }

  async execute({ orderId, deliveryId }) {
    const parsedOrderId = Number(orderId);
    const parsedDeliveryId = Number(deliveryId);
    if (!Number.isInteger(parsedOrderId) || parsedOrderId < 1) {
      throw new AppError('El identificador del pedido no es válido.', 400);
    }
    if (!Number.isInteger(parsedDeliveryId) || parsedDeliveryId < 1) {
      throw new AppError('deliveryId debe ser un entero positivo.', 400);
    }

    const [order, delivery] = await Promise.all([
      this.orderRepository.findById(parsedOrderId),
      this.userRepository.findActiveDeliveryById(parsedDeliveryId)
    ]);
    if (!order) throw new AppError(`El pedido #${parsedOrderId} no fue encontrado.`, 404);
    if (!delivery) throw new AppError('El repartidor no existe, no está activo o no tiene rol DELIVERY.', 404);
    if (delivery.deliveryProfile && !delivery.deliveryProfile.isAvailable) {
      throw new AppError('El repartidor está marcado como no disponible.', 409);
    }
    if (!ASSIGNABLE_STATES.includes(order.status)) {
      throw new AppError('Solo se asignan repartidores a pedidos en preparación o listos para despacho.', 409);
    }

    const previousDeliveryId = order.deliveryId;
    const updated = await this.orderRepository.assignDelivery(
      parsedOrderId,
      parsedDeliveryId,
      order.status,
      { paymentStatus: order.paymentStatus, notes: order.notes }
    );
    const response = updated.toResponse();
    this.orderNotifier.orderUpdated(response, previousDeliveryId);
    return response;
  }
}

module.exports = AssignOrderToDelivery;
