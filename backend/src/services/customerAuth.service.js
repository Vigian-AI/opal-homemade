import bcrypt from "bcryptjs";
import crypto from "crypto";
import { ApiError } from "../middlewares/error.middleware.js";
import { signCustomerToken, verifyCustomerToken } from "../middlewares/customerAuth.middleware.js";
import * as repo from "../repositories/customer.repository.js";
import { sendVerificationEmail, sendVerificationSMS } from "./notification.service.js";

const VERIFICATION_EXPIRY_HOURS = 24;

export const register = async ({ name, whatsapp, email, password, authProvider = "local" }) => {
  // Validate input
  if (!name || !whatsapp) {
    throw new ApiError(400, "Nama dan nomor WhatsApp wajib diisi");
  }
  if (!password || password.length < 6) {
    throw new ApiError(400, "Password minimal 6 karakter");
  }

  // Check if email already exists
  if (email) {
    const existingEmail = await repo.findByEmail(email);
    if (existingEmail) {
      throw new ApiError(409, "Email sudah terdaftar");
    }
  }

  // Check if phone already exists
  const existingPhone = await repo.findByPhone(whatsapp);
  if (existingPhone) {
    throw new ApiError(409, "Nomor WhatsApp sudah terdaftar");
  }

  // Hash password
  const password_hash = await bcrypt.hash(password, 10);

  // Generate verification token
  const verification_token = crypto.randomBytes(32).toString("hex");
  const verification_expires = new Date(Date.now() + VERIFICATION_EXPIRY_HOURS * 60 * 60 * 1000);

  // Create customer
  const customer = await repo.createCustomer({
    name,
    whatsapp,
    email: email?.toLowerCase(),
    password_hash,
    auth_provider: authProvider,
  });

  // Set verification token
  await repo.setVerificationToken(customer.id, verification_token, verification_expires);

  // Send verification email if email provided
  if (email) {
    await sendVerificationEmail(email, verification_token, customer.name);
  }

  // Send verification SMS (placeholder - implement with SMS provider)
  await sendVerificationSMS(whatsapp, verification_token);

  // Generate token for auto-login after registration
  const token = signCustomerToken(customer);

  return {
    customer: {
      id: customer.id,
      name: customer.name,
      whatsapp: customer.whatsapp,
      email: customer.email,
      email_verified: customer.email_verified,
      phone_verified: customer.phone_verified,
      auth_provider: customer.auth_provider,
    },
    token,
    requiresVerification: true,
  };
};

export const login = async ({ identifier, password }) => {
  // Identifier can be email or phone
  const isEmail = identifier.includes("@");
  const customer = isEmail
    ? await repo.findByEmail(identifier.toLowerCase())
    : await repo.findByPhone(identifier);

  if (!customer) {
    throw new ApiError(401, "Email/telepon atau password salah");
  }

  if (!customer.password_hash) {
    throw new ApiError(401, "Akun ini tidak memiliki password. Gunakan login dengan verifikasi OTP.");
  }

  const valid = await bcrypt.compare(password, customer.password_hash);
  if (!valid) {
    throw new ApiError(401, "Email/telepon atau password salah");
  }

  const token = signCustomerToken(customer);

  return {
    token,
    customer: {
      id: customer.id,
      name: customer.name,
      whatsapp: customer.whatsapp,
      email: customer.email,
      email_verified: customer.email_verified,
      phone_verified: customer.phone_verified,
      auth_provider: customer.auth_provider,
    },
  };
};

export const verifyEmail = async (token) => {
  const customer = await repo.findByVerificationToken(token);
  if (!customer) {
    throw new ApiError(400, "Token verifikasi tidak valid atau sudah kedaluwarsa");
  }

  await repo.verifyEmail(customer.id);

  return { message: "Email berhasil diverifikasi" };
};

export const verifyPhone = async (token) => {
  const customer = await repo.findByVerificationToken(token);
  if (!customer) {
    throw new ApiError(400, "Token verifikasi tidak valid atau sudah kedaluwarsa");
  }

  await repo.verifyPhone(customer.id);

  return { message: "Nomor telepon berhasil diverifikasi" };
};

export const resendVerification = async (identifier) => {
  const isEmail = identifier.includes("@");
  const customer = isEmail
    ? await repo.findByEmail(identifier.toLowerCase())
    : await repo.findByPhone(identifier);

  if (!customer) {
    throw new ApiError(404, "Akun tidak ditemukan");
  }

  if (isEmail && customer.email_verified) {
    throw new ApiError(400, "Email sudah terverifikasi");
  }

  if (!isEmail && customer.phone_verified) {
    throw new ApiError(400, "Nomor telepon sudah terverifikasi");
  }

  // Generate new token
  const verification_token = crypto.randomBytes(32).toString("hex");
  const verification_expires = new Date(Date.now() + VERIFICATION_EXPIRY_HOURS * 60 * 60 * 1000);

  await repo.setVerificationToken(customer.id, verification_token, verification_expires);

  // Send verification
  if (isEmail && customer.email) {
    await sendVerificationEmail(customer.email, verification_token, customer.name);
  } else if (!isEmail) {
    await sendVerificationSMS(customer.whatsapp, verification_token);
  }

  return { message: "Kode verifikasi baru telah dikirim" };
};

export const me = async (id) => {
  const customer = await repo.findById(id);
  if (!customer) throw new ApiError(404, "Customer tidak ditemukan");
  return customer;
};

export const updateProfile = async (id, { name, email }) => {
  const customer = await repo.findById(id);
  if (!customer) throw new ApiError(404, "Customer tidak ditemukan");

  if (email && email !== customer.email) {
    const existing = await repo.findByEmail(email);
    if (existing && existing.id !== id) {
      throw new ApiError(409, "Email sudah digunakan");
    }
    // If email changed, require re-verification
    const verification_token = crypto.randomBytes(32).toString("hex");
    const verification_expires = new Date(Date.now() + VERIFICATION_EXPIRY_HOURS * 60 * 60 * 1000);
    await repo.setVerificationToken(id, verification_token, verification_expires);
    await sendVerificationEmail(email, verification_token, name || customer.name);
  }

  return repo.updateCustomer(id, { name, email: email?.toLowerCase() });
};

export const changePassword = async (id, currentPassword, newPassword) => {
  if (!newPassword || newPassword.length < 6) {
    throw new ApiError(400, "Password baru minimal 6 karakter");
  }

  const customer = await repo.findById(id);
  if (!customer || !customer.password_hash) {
    throw new ApiError(404, "Customer tidak ditemukan");
  }

  const valid = await bcrypt.compare(currentPassword, customer.password_hash);
  if (!valid) {
    throw new ApiError(401, "Password saat ini salah");
  }

  const password_hash = await bcrypt.hash(newPassword, 10);
  await repo.updatePassword(id, password_hash);

  return { message: "Password berhasil diubah" };
};