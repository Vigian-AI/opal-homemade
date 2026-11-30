import { query } from "../config/database.js";

export const getSetting = async (key) => {
  const { rows } = await query(
    "SELECT setting_value FROM store_settings WHERE setting_key = $1",
    [key]
  );
  return rows[0]?.setting_value || null;
};

export const setSetting = async (key, value, description) => {
  const { rows } = await query(
    `INSERT INTO store_settings (setting_key, setting_value, description)
     VALUES ($1, $2::jsonb, $3)
     ON CONFLICT (setting_key)
     DO UPDATE SET setting_value = EXCLUDED.setting_value, updated_at = NOW()
     RETURNING *`,
    [key, JSON.stringify(value), description || null]
  );
  return rows[0];
};

export const listSettings = async () => {
  const { rows } = await query("SELECT * FROM store_settings ORDER BY setting_key");
  return rows;
};

export const getOperationalSettings = async () => {
  const op = (await getSetting("operational_settings")) || {};
  return { allow_pickup: true, allow_delivery: true, delivery_fee: 15000, ...op };
};