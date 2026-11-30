import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import { ApiError } from "./error.middleware.js";

export const signToken = (admin) =>
  jwt.sign(
    { id: admin.id, email: admin.email, role: admin.role, name: admin.name },
    env.JWT_SECRET,
    { expiresIn: env.JWT_EXPIRES_IN }
  );

export const authenticate = (req, res, next) => {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) {
    return next(new ApiError(401, "Token autentikasi tidak diberikan"));
  }
  try {
    const token = header.split(" ")[1];
    req.admin = jwt.verify(token, env.JWT_SECRET);
    next();
  } catch {
    next(new ApiError(401, "Token tidak valid atau kedaluwarsa"));
  }
};