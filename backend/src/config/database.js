import { createClient } from "@supabase/supabase-js";
import { env } from "./env.js";
import { ApiError } from "../middlewares/error.middleware.js";

const clientOptions = {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
};

export const supabase = createClient(
  env.SUPABASE_URL,
  env.SUPABASE_SECRET_KEY,
  clientOptions
);

export const supabasePublic = env.SUPABASE_PUBLISHABLE_KEY
  ? createClient(env.SUPABASE_URL, env.SUPABASE_PUBLISHABLE_KEY, clientOptions)
  : null;

export const throwDbError = (error) => {
  if (!error) return;
  if (error instanceof ApiError) throw error;

  const code = error.code;
  const message = error.message || "Terjadi kesalahan pada database Supabase";

  // Custom PL/pgSQL RAISE EXCEPTION dengan format "STATUS:Pesan"
  if (code === "P0001") {
    const match = /^(\d{3}):(.+)$/.exec(message);
    if (match) {
      throw new ApiError(Number(match[1]), match[2].trim());
    }
    throw new ApiError(400, message);
  }

  if (code === "23505") {
    throw new ApiError(409, "Data sudah ada (melanggar aturan unik)", error.details || message);
  }
  if (code === "23503") {
    throw new ApiError(400, "Data masih direferensikan atau referensi tidak valid", error.details || message);
  }
  if (code === "23514") {
    throw new ApiError(400, "Data tidak memenuhi aturan validasi database", error.details || message);
  }
  if (code === "22P02") {
    throw new ApiError(400, "Format parameter atau ID tidak valid");
  }
  if (code === "PGRST205" || code === "42P01" || code === "PGRST202") {
    throw new ApiError(
      500,
      "Skema/fungsi database Supabase belum tersedia. Jalankan backend/database/schema.sql di Supabase SQL Editor terlebih dahulu.",
      message
    );
  }

  throw new ApiError(500, message, error.details);
};

export const unwrap = ({ data, error }) => {
  if (error) throwDbError(error);
  return data;
};

export const checkSupabaseConnection = async () => {
  const response = await fetch(`${env.SUPABASE_URL}/rest/v1/`, {
    headers: {
      apikey: env.SUPABASE_SECRET_KEY,
      Authorization: `Bearer ${env.SUPABASE_SECRET_KEY}`,
    },
  });
  if (!response.ok) {
    throw new Error(`Supabase REST API merespons HTTP ${response.status}`);
  }
  const spec = await response.json();
  const paths = Object.keys(spec.paths || {}).filter((p) => p !== "/");
  return {
    connected: true,
    url: env.SUPABASE_URL,
    exposed_endpoints: paths.length,
  };
};

export default supabase;
