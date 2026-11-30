import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { pool } from "../src/config/database.js";

const __dirname = dirname(fileURLToPath(import.meta.url));

const run = async () => {
  const sql = readFileSync(join(__dirname, "schema.sql"), "utf8");
  console.log("Menjalankan schema.sql ...");
  await pool.query(sql);
  console.log("Skema database berhasil dibuat (18 tabel).");
  await pool.end();
};

run().catch((error) => {
  console.error("Gagal menjalankan migrasi:", error);
  process.exit(1);
});