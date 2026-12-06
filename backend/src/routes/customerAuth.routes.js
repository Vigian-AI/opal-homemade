import { Router } from "express";
import { asyncHandler } from "../middlewares/error.middleware.js";
import { authenticateCustomer, optionalCustomerAuth } from "../middlewares/customerAuth.middleware.js";
import { requireFields } from "../validators/common.validator.js";
import { created, success } from "../utils/response.js";
import * as customerAuthService from "../services/customerAuth.service.js";

const router = Router();

// Register customer
router.post(
  "/register",
  asyncHandler(async (req, res) => {
    requireFields(req.body, ["name", "whatsapp", "password"]);
    const result = await customerAuthService.register(req.body);
    created(res, result, "Registrasi berhasil. Silakan verifikasi email/telepon Anda.");
  })
);

// Login customer
router.post(
  "/login",
  asyncHandler(async (req, res) => {
    requireFields(req.body, ["identifier", "password"]);
    const result = await customerAuthService.login(req.body);
    success(res, result, "Login berhasil");
  })
);

// Get current customer profile
router.get(
  "/me",
  authenticateCustomer,
  asyncHandler(async (req, res) => {
    const customer = await customerAuthService.me(req.customer.id);
    success(res, customer);
  })
);

// Verify email with token
router.get(
  "/verify/email",
  asyncHandler(async (req, res) => {
    const { token } = req.query;
    if (!token) throw new (require("../middlewares/error.middleware.js").ApiError)(400, "Token diperlukan");
    const result = await customerAuthService.verifyEmail(token);
    success(res, result);
  })
);

// Verify phone with token
router.get(
  "/verify/phone",
  asyncHandler(async (req, res) => {
    const { token } = req.query;
    if (!token) throw new (require("../middlewares/error.middleware.js").ApiError)(400, "Token diperlukan");
    const result = await customerAuthService.verifyPhone(token);
    success(res, result);
  })
);

// Resend verification
router.post(
  "/verify/resend",
  asyncHandler(async (req, res) => {
    requireFields(req.body, ["identifier"]);
    const result = await customerAuthService.resendVerification(req.body.identifier);
    success(res, result);
  })
);

// Update profile
router.patch(
  "/me",
  authenticateCustomer,
  asyncHandler(async (req, res) => {
    const result = await customerAuthService.updateProfile(req.customer.id, req.body);
    success(res, result, "Profil diperbarui");
  })
);

// Change password
router.post(
  "/change-password",
  authenticateCustomer,
  asyncHandler(async (req, res) => {
    requireFields(req.body, ["currentPassword", "newPassword"]);
    const result = await customerAuthService.changePassword(
      req.customer.id,
      req.body.currentPassword,
      req.body.newPassword
    );
    success(res, result);
  })
);

export default router;