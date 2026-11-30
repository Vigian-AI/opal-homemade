import { Router } from "express";
import { asyncHandler } from "../middlewares/error.middleware.js";
import { authenticate } from "../middlewares/auth.middleware.js";
import { authorize } from "../middlewares/role.middleware.js";
import { requireFields } from "../validators/common.validator.js";
import { created, success } from "../utils/response.js";
import * as authService from "../services/auth.service.js";

const router = Router();

router.post(
  "/login",
  asyncHandler(async (req, res) => {
    requireFields(req.body, ["email", "password"]);
    const result = await authService.login(req.body);
    success(res, result, "Login berhasil");
  })
);

router.get(
  "/me",
  authenticate,
  asyncHandler(async (req, res) => {
    const admin = await authService.me(req.admin.id);
    success(res, admin);
  })
);

router.get(
  "/admins",
  authenticate,
  authorize("owner"),
  asyncHandler(async (req, res) => {
    success(res, await authService.listAdmins());
  })
);

router.post(
  "/admins",
  authenticate,
  authorize("owner"),
  asyncHandler(async (req, res) => {
    requireFields(req.body, ["name", "email", "password"]);
    created(res, await authService.createAdmin(req.body), "Admin dibuat");
  })
);

router.patch(
  "/admins/:id/active",
  authenticate,
  authorize("owner"),
  asyncHandler(async (req, res) => {
    const isActive = Boolean(req.body.is_active);
    success(res, await authService.setActive(req.params.id, isActive));
  })
);

export default router;