import { query } from "../config/database.js";

export const findOrCreateCustomer = async (client, { name, whatsapp, email }) => {
  const { rows } = await client.query(
    `SELECT * FROM customers WHERE whatsapp = $1 ORDER BY id ASC LIMIT 1`,
    [whatsapp]
  );
  if (rows[0]) return rows[0];
  const created = await client.query(
    `INSERT INTO customers (name, whatsapp, email) VALUES ($1, $2, $3) RETURNING *`,
    [name, whatsapp, email || null]
  );
  return created.rows[0];
};

export const findCustomerById = async (client, id) => {
  const { rows } = await client.query(
    `SELECT id, name, whatsapp, email FROM customers WHERE id = $1`,
    [id]
  );
  return rows[0] || null;
};

export const insertOrder = async (client, order) => {
  const { rows } = await client.query(
    `INSERT INTO orders
     (order_code, customer_id, schedule_id, fulfillment_method, subtotal, delivery_fee,
      total_amount, dp_percentage, dp_required, amount_paid, remaining_amount,
      payment_status, order_status, customer_note, expires_at)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,0,$7,'unpaid','waiting_payment',$10,$11)
     RETURNING *`,
    [
      order.order_code, order.customer_id, order.schedule_id, order.fulfillment_method,
      order.subtotal, order.delivery_fee, order.total_amount, order.dp_percentage,
      order.dp_required, order.customer_note || null, order.expires_at,
    ]
  );
  return rows[0];
};

export const insertOrderItem = async (client, item) => {
  await client.query(
    `INSERT INTO order_items (order_id, variant_id, product_name, variant_name, quantity, unit_price, subtotal)
     VALUES ($1,$2,$3,$4,$5,$6,$7)`,
    [item.order_id, item.variant_id, item.product_name, item.variant_name, item.quantity, item.unit_price, item.subtotal]
  );
};

export const insertDelivery = async (client, delivery) => {
  await client.query(
    `INSERT INTO deliveries
     (order_id, recipient_name, recipient_phone, address, city, postal_code, delivery_fee)
     VALUES ($1,$2,$3,$4,$5,$6,$7)`,
    [delivery.order_id, delivery.recipient_name, delivery.recipient_phone, delivery.address, delivery.city, delivery.postal_code || null, delivery.delivery_fee]
  );
};

export const insertStatusHistory = async (client, { order_id, status, description, changed_by }) => {
  await client.query(
    `INSERT INTO order_status_history (order_id, status, description, changed_by)
     VALUES ($1, $2, $3, $4)`,
    [order_id, status, description || null, changed_by || null]
  );
};

export const findOrderById = async (id) => {
  const { rows } = await query(
    `SELECT o.*, c.name AS customer_name, c.whatsapp, c.email AS customer_email,
       s.schedule_date, s.start_time, s.end_time
     FROM orders o
     JOIN customers c ON c.id = o.customer_id
     JOIN order_schedules s ON s.id = o.schedule_id
     WHERE o.id = $1`,
    [id]
  );
  return rows[0] || null;
};

export const findOrderWithItems = async (id) => {
  const order = await findOrderById(id);
  if (!order) return null;
  const items = await query("SELECT * FROM order_items WHERE order_id = $1 ORDER BY id", [id]);
  const payments = await query("SELECT * FROM payments WHERE order_id = $1 ORDER BY id", [id]);
  const history = await query(
    "SELECT * FROM order_status_history WHERE order_id = $1 ORDER BY created_at ASC",
    [id]
  );
  const delivery = await query("SELECT * FROM deliveries WHERE order_id = $1", [id]);
  return {
    ...order,
    items: items.rows,
    payments: payments.rows,
    history: history.rows,
    delivery: delivery.rows[0] || null,
  };
};

export const trackOrder = async (orderCode, whatsapp) => {
  const { rows } = await query(
    `SELECT o.order_code, o.order_status, o.payment_status, o.total_amount,
       o.amount_paid, o.remaining_amount, o.fulfillment_method,
       s.schedule_date, s.start_time, s.end_time, o.created_at
     FROM orders o
     JOIN customers c ON c.id = o.customer_id
     JOIN order_schedules s ON s.id = o.schedule_id
     WHERE o.order_code = $1 AND c.whatsapp = $2`,
    [orderCode, whatsapp]
  );
  return rows[0] || null;
};

export const listOrders = async ({ status, payment_status, search, from, to }) => {
  const params = [];
  const where = [];
  if (status) { params.push(status); where.push(`o.order_status = $${params.length}`); }
  if (payment_status) { params.push(payment_status); where.push(`o.payment_status = $${params.length}`); }
  if (search) { params.push(`%${search}%`); where.push(`(o.order_code ILIKE $${params.length} OR c.name ILIKE $${params.length})`); }
  if (from) { params.push(from); where.push(`o.created_at >= $${params.length}`); }
  if (to) { params.push(to); where.push(`o.created_at <= $${params.length}`); }
  const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";
  const { rows } = await query(
    `SELECT o.*, c.name AS customer_name, c.whatsapp,
       s.schedule_date, s.start_time, s.end_time
     FROM orders o
     JOIN customers c ON c.id = o.customer_id
     JOIN order_schedules s ON s.id = o.schedule_id
     ${whereSql}
     ORDER BY o.created_at DESC`,
    params
  );
  return rows;
};

export const updateOrderStatus = async (client, id, status, description, changedBy) => {
  const { rows } = await client.query(
    `UPDATE orders SET order_status = $2, updated_at = NOW() WHERE id = $1 RETURNING *`,
    [id, status]
  );
  await client.query(
    `INSERT INTO order_status_history (order_id, status, description, changed_by)
     VALUES ($1, $2, $3, $4)`,
    [id, status, description || null, changedBy || null]
  );
  return rows[0];
};

export const findExpiredOrders = async () => {
  const { rows } = await query(
    `SELECT id, schedule_id FROM orders
     WHERE order_status = 'waiting_payment' AND expires_at IS NOT NULL AND expires_at < NOW()`
  );
  return rows;
};

export const markExpired = async (client, id) => {
  const { rows } = await client.query(
    `UPDATE orders SET order_status = 'expired', updated_at = NOW()
     WHERE id = $1 AND order_status = 'waiting_payment' RETURNING id, schedule_id`,
    [id]
  );
  return rows[0] || null;
};