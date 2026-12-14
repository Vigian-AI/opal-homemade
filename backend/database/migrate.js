import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import pg from "pg";
import { env } from "../src/config/env.js";

const __dirname = dirname(fileURLToPath(import.meta.url));

const isSupabasePostgresUrl = (url) =>
  typeof url === "string" &&
  (url.includes("supabase.co") || url.includes("supabase.com"));

const run = async () => {
  const dbUrl = process.env.SUPABASE_DB_URL || env.DATABASE_URL;

  if (!isSupabasePostgresUrl(dbUrl)) {
    console.log("============================================================");
    console.log("Migrasi Skema Database Supabase");
    console.log("============================================================");
    console.log(`Target project : ${env.SUPABASE_URL}`);
    console.log("");
    console.log(
      "Supabase REST API (SUPABASE_SECRET_KEY) tidak mendukung eksekusi DDL (CREATE TABLE/FUNCTION) langsung."
    );
    console.log("");
    console.log("Pilih salah satu cara untuk menerapkan skema:");
    console.log("1. (Direkomendasikan) Buka Supabase Dashboard -> SQL Editor,");
    console.log("   lalu jalankan isi file: backend/database/schema.sql");
    console.log("   Setelah itu jalankan: npm run db:seed");
    console.log("");
    console.log("2. Atau tambahkan SUPABASE_DB_URL (Connection String Pooler PostgreSQL");
    console.log("   dari Supabase Dashboard -> Connect) ke backend/.env,");
    console.log("   lalu jalankan ulang: npm run db:schema");
    console.log("============================================================");
    return;
  }

  const sql = readFileSync(join(__dirname, "schema.sql"), "utf8");
  const client = new pg.Client({
    connectionString: dbUrl,
    ssl: { rejectUnauthorized: false },
  });

  console.log("Menghubungkan ke PostgreSQL Supabase ...");
  await client.connect();
  try {
    console.log("Menjalankan schema.sql (19 tabel + 6 fungsi RPC) ...");
    await client.query(sql);
    console.log("Skema database Supabase berhasil dibuat.");
  } finally {
    await client.end();
  }
};

run().catch((error) => {
  console.error("Gagal menjalankan migrasi:", error);
  process.exit(1);
});
