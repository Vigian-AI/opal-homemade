import pg from "pg";
import { env } from "./env.js";

const { Pool } = pg;

// Kembalikan tipe DATE (OID 1082) sebagai string 'YYYY-MM-DD' agar
// perbandingan tanggal (validasi H-N) konsisten tanpa efek zona waktu.
pg.types.setTypeParser(pg.types.builtins.DATE, (value) => value);

export const pool = new Pool({
  connectionString: env.DATABASE_URL,
  max: 10,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 10000,
});

pool.on("error", (error) => {
  console.error("Unexpected database error:", error);
});

export const query = (text, params) => pool.query(text, params);

export const withTransaction = async (handler) => {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await handler(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};

export default pool;