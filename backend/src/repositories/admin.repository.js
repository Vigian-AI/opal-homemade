import { query } from "../config/database.js";

// ---------- Orders ----------
export const updateOrderStatusTx = async (client, id, status, description, changedBy) => {
  const { rows } = await client.query(
    `UPDATE orders SET order_status = $2, updated_at = NOW() WHERE id = $1 RETURNING *`,
    [id, status]
  );
  if (rows[0]) {
    await client.query(
      `INSERT INTO order_status_history (order_id, status, description, changed_by)
       VALUES ($1, $2, $3, $4)`,
      [id, status, description || null, changedBy || null]
    );
  }
  return rows[0] || null;
};

// ---------- Delivery ----------
export const listDeliveries = async () => {
  const { rows } = await query(
    `SELECT d.*, o.order_code, c.name AS customer_name, c.whatsapp,
       s.schedule_date, s.start_time, s.end_time
     FROM deliveries d
     JOIN orders o ON o.id = d.order_id
     JOIN customers c ON c.id = o.customer_id
     JOIN order_schedules s ON s.id = o.schedule_id
     ORDER BY s.schedule_date ASC, s.start_time ASC`
  );
  return rows;
};

export const updateDeliveryTx = async (client, id, data) => {
  const { delivery_status, courier_name, tracking_number, note } = data;
  const { rows } = await client.query(
    `UPDATE deliveries SET
       delivery_status = COALESCE($2, delivery_status),
       courier_name = COALESCE($3, courier_name),
       tracking_number = COALESCE($4, tracking_number),
       delivery_note = COALESCE($5, delivery_note),
       delivered_at = CASE WHEN $2 = 'delivered' THEN NOW() ELSE delivered_at END
     WHERE id = $1 RETURNING *`,
    [id, delivery_status, courier_name, tracking_number, note]
  );
  return rows[0] || null;
};

// ---------- Customers ----------
export const listCustomers = async (search) => {
  const params = [];
  let where = "";
  if (search) {
    params.push(`%${search}%`);
    where = `WHERE c.name ILIKE $1 OR c.whatsapp ILIKE $1`;
  }
  const { rows } = await query(
    `SELECT c.id, c.name, c.whatsapp, c.email, c.created_at,
       COUNT(o.id)::int AS total_orders,
       COALESCE(SUM(o.total_amount) FILTER (WHERE o.payment_status='paid'),0) AS total_spent
     FROM customers c
     LEFT JOIN orders o ON o.customer_id = c.id
     ${where}
     GROUP BY c.id
     ORDER BY total_spent DESC, c.created_at DESC`,
    params
  );
  return rows;
};

// ---------- Expenses ----------
export const listExpenseCategories = async () => {
  const { rows } = await query(
    "SELECT * FROM expense_categories WHERE is_active = TRUE ORDER BY name"
  );
  return rows;
};

export const listExpenses = async ({ from, to }) => {
  const params = [];
  let where = "";
  if (from && to) {
    params.push(from, to);
    where = `WHERE e.expense_date BETWEEN $1 AND $2`;
  }
  const { rows } = await query(
    `SELECT e.*, ec.name AS category_name, a.name AS admin_name
     FROM expenses e
     JOIN expense_categories ec ON ec.id = e.category_id
     LEFT JOIN admins a ON a.id = e.admin_id
     ${where}
     ORDER BY e.expense_date DESC, e.id DESC`,
    params
  );
  return rows;
};

export const createExpense = async (data, adminId) => {
  const { category_id, description, amount, expense_date, receipt_image } = data;
  const { rows } = await query(
    `INSERT INTO expenses (category_id, admin_id, description, amount, expense_date, receipt_image)
     VALUES ($1,$2,$3,$4,COALESCE($5,CURRENT_DATE),$6) RETURNING *`,
    [category_id, adminId, description, amount, expense_date || null, receipt_image || null]
  );
  return rows[0];
};

// ---------- Production ----------
export const productionSummary = async (scheduleDate) => {
  const params = [];
  let where = "";
  if (scheduleDate) {
    params.push(scheduleDate);
    where = `WHERE s.schedule_date = $1`;
  }
  const { rows } = await query(
    `SELECT oi.product_name, oi.variant_name,
       SUM(oi.quantity)::int AS total_quantity,
       s.schedule_date, s.start_time, s.end_time
     FROM order_items oi
     JOIN orders o ON o.id = oi.order_id
     JOIN order_schedules s ON s.id = o.schedule_id
     ${where}
       AND o.order_status IN ('confirmed','in_production','ready','shipping')
     GROUP BY oi.product_name, oi.variant_name, s.schedule_date, s.start_time, s.end_time
     ORDER BY s.schedule_date, s.start_time`,
    params
  );
  return rows;
};

export const listProductionBatches = async () => {
  const { rows } = await query(
    `SELECT b.*, s.schedule_date, s.start_time, s.end_time
     FROM production_batches b
     JOIN order_schedules s ON s.id = b.schedule_id
     ORDER BY s.schedule_date DESC, b.id DESC`
  );
  return rows;
};

export const createProductionBatch = async (data) => {
  const { schedule_id, batch_name, production_note } = data;
  const { rows } = await query(
    `INSERT INTO production_batches (schedule_id, batch_name, production_note)
     VALUES ($1,$2,$3) RETURNING *`,
    [schedule_id, batch_name, production_note || null]
  );
  return rows[0];
};

// ---------- Settings ----------
export const setSetting = async (key, value, description) => {
  const { rows } = await query(
    `INSERT INTO store_settings (setting_key, setting_value, description)
     VALUES ($1,$2::jsonb,$3)
     ON CONFLICT (setting_key) DO UPDATE SET setting_value = EXCLUDED.setting_value, updated_at = NOW()
     RETURNING *`,
    [key, JSON.stringify(value), description || null]
  );
  return rows[0];
};