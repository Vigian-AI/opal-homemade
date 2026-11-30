import { Router } from "express";
import { asyncHandler } from "../middlewares/error.middleware.js";
import { authenticate } from "../middlewares/auth.middleware.js";
import { authorize } from "../middlewares/role.middleware.js";
import { requireFields } from "../validators/common.validator.js";
import { created, success } from "../utils/response.js";
import * as service from "../services/schedule.service.js";

const router = Router();

// Publik: slot yang masih tersedia
router.get(
  "/available",
  asyncHandler(async (req, res) => {
    success(res, await service.listAvailable());
  })
);

// Admin: semua jadwal
router.get(
  "/",
  authenticate,
  asyncHandler(async (req, res) => {
    success(res, await service.listAll());
  })
);

router.post(
  "/",
  authenticate,
  authorize("owner", "admin"),
  asyncHandler(async (req, res) => {
    requireFields(req.body, ["schedule_date", "start_time", "end_time", "capacity"]);
    created(res, await service.create(req.body), "Jadwal dibuat");
  })
);

router.patch(
  "/:id/active",
  authenticate,
  authorize("owner", "admin"),
  asyncHandler(async (req, res) => {
    success(res, await service.setActive(req.params.id, Boolean(req.body.is_active)));
  })
);

router.delete(
  "/:id",
  authenticate,
  authorize("owner"),
  asyncHandler(async (req, res) => {
    await service.remove(req.params.id);
    success(res, null, "Jadwal dihapus");
  })
);

export default router;