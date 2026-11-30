import { query } from "../config/database.js";

export const findByEmail = async (email) => {
  const { rows } = await query("SELECT * FROM admins WHERE email = $1 LIMIT 1", [email]);
  return rows[0] || null;
};

export const findById = async (id) => {
  const { rows } = await query(
    "SELECT id, name, email, role, is_active FROM admins WHERE id = $1",
    [id]
  );
  return rows[0] || null;
};

export const listAdmins = async () => {
  const { rows } = await query(
    "SELECT id, name, email, role, is_active, created_at FROM admins ORDER BY id ASC"
  );
  return rows;
};

export const createAdmin = async ({ name, email, password_hash, role }) => {
  const { rows } = await query(
    `INSERT INTO admins (name, email, password_hash, role)
     VALUES ($1, $2, $3, $4)
     RETURNING id, name, email, role, is_active, created_at`,
    [name, email, password_hash, role || "admin"]
  );
  return rows[0];
};

export const updateAdminActive = async (id, isActive) => {
  const { rows } = await query(
    "UPDATE admins SET is_active = $2, updated_at = NOW() WHERE id = $1 RETURNING id, name, email, role, is_active",
    [id, isActive]
  );
  return rows[0];
};