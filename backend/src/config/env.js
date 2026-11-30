import dotenv from "dotenv";

dotenv.config();

export const env = {
  PORT: Number(process.env.PORT) || 3000,
  DATABASE_URL: process.env.DATABASE_URL,
  JWT_SECRET: process.env.JWT_SECRET || "dev-secret-change-me",
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || "8h",
  FRONTEND_URL: process.env.FRONTEND_URL || "http://localhost:5173",
  APP_NAME: process.env.APP_NAME || "Homemade Opal Bolu & Bolen",
  NODE_ENV: process.env.NODE_ENV || "development",
};

if (!env.DATABASE_URL) {
  throw new Error("DATABASE_URL tidak ditemukan. Isi file backend/.env terlebih dahulu.");
}