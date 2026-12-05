const test = require('node:test');
const assert = require('node:assert/strict');
const Order = require('../src/domain/entities/Order');
const AssignOrderToDelivery = require('../src/use-cases/delivery/AssignOrderToDelivery');
const AcceptDelivery = require('../src/use-cases/delivery/AcceptDelivery');
const StartDelivery = require('../src/use-cases/delivery/StartDelivery');

const buildOrder = (data) => new Order({ id: 5, clientId: 2, total: 5, subtotal: 4.42, ...data });

const fakeRepository = (order) => ({
  findById: async () => order,
  assignDelivery: async (id, deliveryId) => buildOrder({ ...order, deliveryId, acceptedAt: null }),
  acceptDelivery: async () => buildOrder({ ...order, acceptedAt: new Date() }),
  updateStatus: async (id, status) => buildOrder({ ...order, status })
});

const recorder = () => {
  const events = [];
  return { events, orderCreated: (o) => events.push(['created', o]), orderUpdated: (o) => events.push(['updated', o]) };
};

test('solo asigna repartidor a pedidos en preparación o listos', async () => {
  const userRepository = { findActiveDeliveryById: async () => ({ id: 9, deliveryProfile: { isAvailable: true } }) };
  const pending = new AssignOrderToDelivery({ orderRepository: fakeRepository(buildOrder({ status: 'CREADO' })), userRepository });
  await assert.rejects(pending.execute({ orderId: 5, deliveryId: 9 }), { statusCode: 409 });

  const notifier = recorder();
  const ready = new AssignOrderToDelivery({
    orderRepository: fakeRepository(buildOrder({ status: 'LISTO_PARA_DESPACHO' })),
    userRepository,
    orderNotifier: notifier
  });
  const result = await ready.execute({ orderId: 5, deliveryId: 9 });
  assert.equal(result.deliveryId, 9);
  assert.equal(notifier.events[0][0], 'updated');
});

test('el repartidor no puede iniciar ruta sin aceptar el pedido', async () => {
  const order = buildOrder({ status: 'LISTO_PARA_DESPACHO', deliveryId: 9 });
  const start = new StartDelivery({ orderRepository: fakeRepository(order) });
  await assert.rejects(start.execute({ orderId: 5, deliveryId: 9 }), { statusCode: 409 });

  const accepted = await new AcceptDelivery({ orderRepository: fakeRepository(order) }).execute({ orderId: 5, deliveryId: 9 });
  assert.ok(accepted.acceptedAt);

  const onRoute = await new StartDelivery({ orderRepository: fakeRepository(buildOrder({ ...order, acceptedAt: new Date() })) })
    .execute({ orderId: 5, deliveryId: 9 });
  assert.equal(onRoute.status, 'EN_CAMINO');
});

test('otro repartidor no puede aceptar un pedido ajeno', async () => {
  const order = buildOrder({ status: 'LISTO_PARA_DESPACHO', deliveryId: 9 });
  await assert.rejects(new AcceptDelivery({ orderRepository: fakeRepository(order) }).execute({ orderId: 5, deliveryId: 3 }), { statusCode: 403 });
});
