import { query } from "../config/database.js";

export const findByEmail = async (email) => {
  const { rows } = await query("SELECT * FROM customers WHERE email = $1 LIMIT 1", [email.toLowerCase()]);
  return rows[0] || null;
};

export const findByPhone = async (phone) => {
  const { rows } = await query("SELECT * FROM customers WHERE whatsapp = $1 LIMIT 1", [phone]);
  return rows[0] || null;
};

export const findById = async (id) => {
  const { rows } = await query(
    `SELECT id, name, whatsapp, email, email_verified, phone_verified, auth_provider, created_at 
     FROM customers WHERE id = $1`,
    [id]
  );
  return rows[0] || null;
};

export const findByVerificationToken = async (token) => {
  const { rows } = await query(
    `SELECT * FROM customers WHERE verification_token = $1 AND verification_expires > NOW() LIMIT 1`,
    [token]
  );
  return rows[0] || null;
};

export const createCustomer = async ({ name, whatsapp, email, password_hash, auth_provider = "local" }) => {
  const { rows } = await query(
    `INSERT INTO customers (name, whatsapp, email, password_hash, auth_provider)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING id, name, whatsapp, email, email_verified, phone_verified, auth_provider, created_at`,
    [name, whatsapp, email?.toLowerCase() || null, password_hash, auth_provider]
  );
  return rows[0];
};

export const updateCustomer = async (id, updates) => {
  const fields = [];
  const values = [id];
  let paramIndex = 2;

  for (const [key, value] of Object.entries(updates)) {
    if (value !== undefined) {
      fields.push(`${key} = $${paramIndex}`);
      values.push(value);
      paramIndex++;
    }
  }

  if (fields.length === 0) return null;

  fields.push("updated_at = NOW()");

  const { rows } = await query(
    `UPDATE customers SET ${fields.join(", ")} WHERE id = $1 
     RETURNING id, name, whatsapp, email, email_verified, phone_verified, auth_provider, created_at`,
    values
  );
  return rows[0] || null;
};

export const setVerificationToken = async (id, token, expiresAt) => {
  const { rows } = await query(
    `UPDATE customers SET verification_token = $2, verification_expires = $3, updated_at = NOW() 
     WHERE id = $1 RETURNING id`,
    [id, token, expiresAt]
  );
  return rows[0] || null;
};

export const verifyEmail = async (id) => {
  const { rows } = await query(
    `UPDATE customers SET email_verified = TRUE, verification_token = NULL, verification_expires = NULL, updated_at = NOW() 
     WHERE id = $1 RETURNING id, email_verified`,
    [id]
  );
  return rows[0] || null;
};

export const verifyPhone = async (id) => {
  const { rows } = await query(
    `UPDATE customers SET phone_verified = TRUE, updated_at = NOW() 
     WHERE id = $1 RETURNING id, phone_verified`,
    [id]
  );
  return rows[0] || null;
};

export const updatePassword = async (id, password_hash) => {
  const { rows } = await query(
    `UPDATE customers SET password_hash = $2, updated_at = NOW() WHERE id = $1 RETURNING id`,
    [id, password_hash]
  );
  return rows[0] || null;
};

export const findOrCreateCustomer = async (client, { name, whatsapp, email }) => {
  const { rows: existing } = await client.query(
    "SELECT * FROM customers WHERE whatsapp = $1 LIMIT 1",
    [whatsapp]
  );
  if (existing[0]) return existing[0];

  const { rows } = await client.query(
    `INSERT INTO customers (name, whatsapp, email) VALUES ($1, $2, $3) 
     RETURNING id, name, whatsapp, email, email_verified, phone_verified, auth_provider, created_at`,
    [name, whatsapp, email?.toLowerCase() || null]
  );
  return rows[0];
};