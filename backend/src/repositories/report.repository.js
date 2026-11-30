import { query } from "../config/database.js";

export const totalOrdersToday = async () => {
  const { rows } = await query(
    `SELECT COUNT(*)::int AS total FROM orders
     WHERE created_at >= date_trunc('day', NOW()) AND order_status <> 'cancelled'`
  );
  return rows[0].total;
};

export const totalIncomeToday = async () => {
  const { rows } = await query(
    `SELECT COALESCE(SUM(amount),0) AS total FROM payments
     WHERE verification_status = 'approved' AND payment_type IN ('dp','settlement')
       AND verified_at >= date_trunc('day', NOW())`
  );
  return Number(rows[0].total);
};

export const countByStatus = async () => {
  const { rows } = await query(
    `SELECT order_status, COUNT(*)::int AS total FROM orders GROUP BY order_status`
  );
  return rows;
};

export const countByPaymentStatus = async () => {
  const { rows } = await query(
    `SELECT payment_status, COUNT(*)::int AS total, COALESCE(SUM(remaining_amount),0) AS outstanding
     FROM orders GROUP BY payment_status`
  );
  return rows;
};

export const salesByDay = async (days = 7) => {
  const { rows } = await query(
    `SELECT d::date AS date, COALESCE(SUM(p.amount),0) AS total
     FROM generate_series(date_trunc('day', NOW()) - ($1::int - 1) * INTERVAL '1 day',
                          date_trunc('day', NOW()), INTERVAL '1 day') AS d
     LEFT JOIN payments p
       ON p.verification_status = 'approved' AND p.payment_type IN ('dp','settlement')
       AND date_trunc('day', p.verified_at) = d
     GROUP BY d ORDER BY d`,
    [days]
  );
  return rows;
};

export const topProducts = async (limit = 10) => {
  const { rows } = await query(
    `SELECT oi.product_name, SUM(oi.quantity)::int AS total_sold,
       SUM(oi.subtotal) AS total_sales
     FROM order_items oi JOIN orders o ON o.id = oi.order_id
     WHERE o.payment_status = 'paid' AND o.order_status <> 'cancelled'
     GROUP BY oi.product_name ORDER BY total_sold DESC LIMIT $1`,
    [limit]
  );
  return rows;
};

export const byFulfillment = async () => {
  const { rows } = await query(
    `SELECT fulfillment_method, COUNT(*)::int AS total FROM orders
     WHERE order_status <> 'cancelled' GROUP BY fulfillment_method`
  );
  return rows;
};

export const outstanding = async () => {
  const { rows } = await query(
    `SELECT COUNT(*)::int AS unpaid_orders, COALESCE(SUM(remaining_amount),0) AS outstanding_amount
     FROM orders WHERE payment_status IN ('unpaid','partially_paid')
       AND order_status NOT IN ('cancelled','expired')`
  );
  return rows[0];
};

export const financeSummary = async (from, to) => {
  const params = [];
  let filter = "";
  if (from && to) {
    params.push(from, to);
    filter = `WHERE expense_date BETWEEN $${params.length - 1} AND $${params.length}`;
  }
  const income = await query(
    `SELECT COALESCE(SUM(amount),0) AS total FROM payments
     WHERE verification_status='approved' AND payment_type IN ('dp','settlement')
       AND verified_at >= COALESCE($1::timestamptz, '-infinity')
       AND verified_at <= COALESCE($2::timestamptz, 'infinity')`,
    [from || null, to || null]
  );
  const expense = await query(
    `SELECT COALESCE(SUM(amount),0) AS total FROM expenses ${filter}`,
    params
  );
  const incomeTotal = Number(income.rows[0].total);
  const expenseTotal = Number(expense.rows[0].total);
  return {
    income: incomeTotal,
    expense: expenseTotal,
    profit: incomeTotal - expenseTotal,
  };
};

export const recentActivity = async (limit = 10) => {
  const { rows } = await query(
    `SELECT h.order_id, o.order_code, h.status, h.description, h.created_at
     FROM order_status_history h JOIN orders o ON o.id = h.order_id
     ORDER BY h.created_at DESC LIMIT $1`,
    [limit]
  );
  return rows;
};