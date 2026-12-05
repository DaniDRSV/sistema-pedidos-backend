const test = require('node:test');
const assert = require('node:assert/strict');
const GetSalesDashboard = require('../src/use-cases/reports/GetSalesDashboard');

const reportRepository = {
  getSummary: async () => ({ salesToday: 12.5, ordersToday: 2 }),
  getDailySales: async (days) => Array.from({ length: days }, (_, i) => ({ date: `d${i}`, orders: 0, total: 0 })),
  getTopProducts: async () => [{ productId: 1, name: 'Pupusa revuelta', quantity: 6, revenue: 6 }],
  getStatusBreakdown: async () => [{ status: 'ENTREGADO', total: 3 }]
};

test('arma el dashboard de ventas con el rango pedido', async () => {
  const result = await new GetSalesDashboard({ reportRepository }).execute({ days: '14' });
  assert.equal(result.range, 14);
  assert.equal(result.dailySales.length, 14);
  assert.equal(result.topProducts[0].name, 'Pupusa revuelta');
  assert.equal(result.summary.ordersToday, 2);
});

test('rechaza rangos no permitidos', async () => {
  await assert.rejects(new GetSalesDashboard({ reportRepository }).execute({ days: 90 }), { statusCode: 400 });
});
