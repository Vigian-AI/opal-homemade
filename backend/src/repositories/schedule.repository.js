import { query } from "../config/database.js";
import { getMinimumOrderDate } from "../utils/date.util.js";

export const listAvailable = async (minimumDays = 3) => {
  const minDate = getMinimumOrderDate(minimumDays);
  const { rows } = await query(
    `SELECT id, schedule_date, start_time, end_time, capacity, reserved_orders,
       (capacity - reserved_orders) AS remaining
     FROM order_schedules
     WHERE is_active = TRUE
       AND schedule_date >= $1
       AND reserved_orders < capacity
     ORDER BY schedule_date ASC, start_time ASC`,
    [minDate]
  );
  return rows;
};

export const listAll = async () => {
  const { rows } = await query(
    `SELECT id, schedule_date, start_time, end_time, capacity, reserved_orders,
       (capacity - reserved_orders) AS remaining, is_active
     FROM order_schedules
     ORDER BY schedule_date DESC, start_time ASC`
  );
  return rows;
};

export const findByIdForUpdate = async (client, id) => {
  const { rows } = await client.query(
    `SELECT * FROM order_schedules WHERE id = $1 FOR UPDATE`,
    [id]
  );
  return rows[0] || null;
};

export const reserveSlot = async (client, id) => {
  const { rowCount } = await client.query(
    `UPDATE order_schedules
     SET reserved_orders = reserved_orders + 1
     WHERE id = $1 AND is_active = TRUE AND reserved_orders < capacity`,
    [id]
  );
  return rowCount;
};

export const releaseSlot = async (client, id) => {
  await client.query(
    `UPDATE order_schedules
     SET reserved_orders = GREATEST(reserved_orders - 1, 0)
     WHERE id = $1`,
    [id]
  );
};

export const createSchedule = async (data) => {
  const { schedule_date, start_time, end_time, capacity } = data;
  const { rows } = await query(
    `INSERT INTO order_schedules (schedule_date, start_time, end_time, capacity)
     VALUES ($1, $2, $3, $4) RETURNING *`,
    [schedule_date, start_time, end_time, capacity]
  );
  return rows[0];
};

export const setScheduleActive = async (id, isActive) => {
  const { rows } = await query(
    "UPDATE order_schedules SET is_active = $2 WHERE id = $1 RETURNING *",
    [id, isActive]
  );
  return rows[0];
};

export const deleteSchedule = async (id) => {
  await query("DELETE FROM order_schedules WHERE id = $1", [id]);
};

export const getPreorderRules = async () => {
  const { rows } = await query(
    `SELECT setting_value FROM store_settings WHERE setting_key = 'preorder_rules'`
  );
  return rows[0]?.setting_value || { minimum_days: 3, dp_percentage: 50, payment_expiry_hours: 2 };
};