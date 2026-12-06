import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import { ApiError } from "./error.middleware.js";

export const signCustomerToken = (customer) =>
  jwt.sign(
    { id: customer.id, email: customer.email, whatsapp: customer.whatsapp, name: customer.name },
    env.JWT_SECRET,
    { expiresIn: env.JWT_EXPIRES_IN }
  );

export const verifyCustomerToken = (token) =>
  jwt.verify(token, env.JWT_SECRET);

export const authenticateCustomer = (req, res, next) => {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) {
    return next(new ApiError(401, "Token autentikasi tidak diberikan"));
  }
  try {
    const token = header.split(" ")[1];
    req.customer = verifyCustomerToken(token);
    next();
  } catch {
    next(new ApiError(401, "Token tidak valid atau kedaluwarsa"));
  }
};

export const optionalCustomerAuth = (req, res, next) => {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) {
    return next();
  }
  try {
    const token = header.split(" ")[1];
    req.customer = verifyCustomerToken(token);
  } catch {
    // Ignore invalid token, continue as guest
  }
  next();
};