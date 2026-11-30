import { ApiError } from "../middlewares/error.middleware.js";

export const requireFields = (body, fields) => {
  const missing = fields.filter(
    (f) => body[f] === undefined || body[f] === null || body[f] === ""
  );
  if (missing.length) {
    throw new ApiError(400, `Field wajib diisi: ${missing.join(", ")}`);
  }
};

export const isEmail = (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

export const normalizeWhatsapp = (value) => {
  let number = String(value).replace(/[^0-9]/g, "");
  if (number.startsWith("0")) number = `62${number.slice(1)}`;
  if (!number.startsWith("62")) number = `62${number}`;
  return number;
};

export const validateWhatsapp = (value) => {
  const normalized = normalizeWhatsapp(value);
  if (normalized.length < 10 || normalized.length > 15) {
    throw new ApiError(400, "Nomor WhatsApp tidak valid");
  }
  return normalized;
};