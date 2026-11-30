import bcrypt from "bcryptjs";
import { ApiError } from "../middlewares/error.middleware.js";
import { signToken } from "../middlewares/auth.middleware.js";
import * as repo from "../repositories/auth.repository.js";

export const login = async ({ email, password }) => {
  const admin = await repo.findByEmail(email);
  if (!admin) throw new ApiError(401, "Email atau password salah");
  if (!admin.is_active) throw new ApiError(403, "Akun admin tidak aktif");
  const valid = await bcrypt.compare(password, admin.password_hash);
  if (!valid) throw new ApiError(401, "Email atau password salah");
  const token = signToken(admin);
  return {
    token,
    admin: { id: admin.id, name: admin.name, email: admin.email, role: admin.role },
  };
};

export const me = async (id) => {
  const admin = await repo.findById(id);
  if (!admin) throw new ApiError(404, "Admin tidak ditemukan");
  return admin;
};

export const listAdmins = () => repo.listAdmins();

export const createAdmin = async ({ name, email, password, role }) => {
  const existing = await repo.findByEmail(email);
  if (existing) throw new ApiError(409, "Email sudah digunakan");
  const hash = await bcrypt.hash(password, 10);
  return repo.createAdmin({ name, email, password_hash: hash, role });
};

export const setActive = (id, isActive) => repo.updateAdminActive(id, isActive);