import dotenv from "dotenv";

dotenv.config();

export const env = {
  PORT: Number(process.env.PORT) || 3000,
  DATABASE_URL: process.env.DATABASE_URL || null,
  SUPABASE_URL: process.env.SUPABASE_URL,
  SUPABASE_PUBLISHABLE_KEY: process.env.SUPABASE_PUBLISHABLE_KEY || null,
  SUPABASE_SECRET_KEY:
    process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY,
  SUPABASE_JWKS_URL: process.env.SUPABASE_JWKS_URL || null,
  SUPABASE_PRODUCT_BUCKET:
    process.env.SUPABASE_PRODUCT_BUCKET || "product-images",
  JWT_SECRET: process.env.JWT_SECRET || "dev-secret-change-me",
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || "8h",
  FRONTEND_URL: process.env.FRONTEND_URL || "http://localhost:5173",
  APP_NAME: process.env.APP_NAME || "Homemade Opal Bolu & Bolen",
  NODE_ENV: process.env.NODE_ENV || "development",
};

if (!env.SUPABASE_URL || !env.SUPABASE_SECRET_KEY) {
  throw new Error(
    "SUPABASE_URL dan SUPABASE_SECRET_KEY tidak ditemukan. Isi file backend/.env terlebih dahulu."
  );
}
