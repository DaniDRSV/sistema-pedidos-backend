class IOrderNotifier {
  orderCreated(order) { throw new Error('Not implemented'); }
  orderUpdated(order, previousDeliveryId) { throw new Error('Not implemented'); }
}

const silentNotifier = {
  orderCreated: () => {},
  orderUpdated: () => {}
};

module.exports = { IOrderNotifier, silentNotifier };
