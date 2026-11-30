import { ApiError } from "./error.middleware.js";

export const authorize = (...allowedRoles) => (req, res, next) => {
  if (!req.admin) return next(new ApiError(401, "Belum terautentikasi"));
  if (allowedRoles.length && !allowedRoles.includes(req.admin.role)) {
    return next(new ApiError(403, "Anda tidak memiliki akses untuk tindakan ini"));
  }
  next();
};