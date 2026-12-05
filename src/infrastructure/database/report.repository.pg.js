const IReportRepository = require('../../domain/repositories/IReportRepository');
const pool = require('./postgres');

const TIME_ZONE = 'America/El_Salvador';

class ReportRepositoryPG extends IReportRepository {
  async localDate(column) {
    if (!this.columnType) {
      const { rows } = await pool.query(
        `SELECT data_type FROM information_schema.columns
         WHERE table_name = 'orders' AND column_name = 'created_at'`
      );
      this.columnType = rows[0]?.data_type || 'timestamp without time zone';
    }
    return this.columnType === 'timestamp with time zone'
      ? `(${column} AT TIME ZONE '${TIME_ZONE}')`
      : `(${column} AT TIME ZONE 'UTC' AT TIME ZONE '${TIME_ZONE}')`;
  }

  async getSummary() {
    const createdAt = await this.localDate('created_at');
    const today = `(CURRENT_TIMESTAMP AT TIME ZONE '${TIME_ZONE}')::date`;
    const { rows } = await pool.query(
      `SELECT
         COALESCE(SUM(total) FILTER (WHERE ${createdAt}::date = ${today} AND status <> 'CANCELADO'), 0) AS sales_today,
         COUNT(*) FILTER (WHERE ${createdAt}::date = ${today})::int AS orders_today,
         COUNT(*) FILTER (WHERE status IN ('CREADO', 'PAGADO', 'EN_PREPARACION', 'LISTO_PARA_DESPACHO', 'EN_CAMINO'))::int AS active_orders,
         COUNT(*) FILTER (WHERE status = 'ENTREGADO')::int AS delivered_orders,
         COALESCE(AVG(total) FILTER (WHERE status <> 'CANCELADO'), 0) AS average_ticket,
         COALESCE(SUM(total) FILTER (WHERE status <> 'CANCELADO'), 0) AS total_sales
       FROM orders`
    );
    const row = rows[0];
    return {
      salesToday: Number(row.sales_today),
      ordersToday: row.orders_today,
      activeOrders: row.active_orders,
      deliveredOrders: row.delivered_orders,
      averageTicket: Math.round(Number(row.average_ticket) * 100) / 100,
      totalSales: Number(row.total_sales)
    };
  }

  async getDailySales(days) {
    const createdAt = await this.localDate('o.created_at');
    const { rows } = await pool.query(
      `SELECT to_char(d.day, 'YYYY-MM-DD') AS date,
              COUNT(o.id)::int AS orders,
              COALESCE(SUM(o.total), 0) AS total
       FROM generate_series(
              (CURRENT_TIMESTAMP AT TIME ZONE '${TIME_ZONE}')::date - ($1::int - 1),
              (CURRENT_TIMESTAMP AT TIME ZONE '${TIME_ZONE}')::date,
              interval '1 day'
            ) AS d(day)
       LEFT JOIN orders o ON ${createdAt}::date = d.day::date AND o.status <> 'CANCELADO'
       GROUP BY d.day
       ORDER BY d.day`,
      [days]
    );
    return rows.map((row) => ({ date: row.date, orders: row.orders, total: Number(row.total) }));
  }

  async getTopProducts(days, limit) {
    const createdAt = await this.localDate('o.created_at');
    const { rows } = await pool.query(
      `SELECT i.product_id, i.product_name_snapshot AS name,
              SUM(i.quantity)::int AS quantity,
              SUM(i.subtotal) AS revenue
       FROM order_items i
       JOIN orders o ON o.id = i.order_id
       WHERE o.status <> 'CANCELADO'
         AND ${createdAt}::date >= (CURRENT_TIMESTAMP AT TIME ZONE '${TIME_ZONE}')::date - ($1::int - 1)
       GROUP BY i.product_id, i.product_name_snapshot
       ORDER BY quantity DESC, revenue DESC
       LIMIT $2`,
      [days, limit]
    );
    return rows.map((row) => ({
      productId: row.product_id,
      name: row.name,
      quantity: row.quantity,
      revenue: Number(row.revenue)
    }));
  }

  async getStatusBreakdown() {
    const { rows } = await pool.query(
      'SELECT status, COUNT(*)::int AS total FROM orders GROUP BY status ORDER BY total DESC'
    );
    return rows;
  }
}

module.exports = ReportRepositoryPG;
