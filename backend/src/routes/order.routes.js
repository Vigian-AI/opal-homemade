import { Router } from "express";
import { asyncHandler } from "../middlewares/error.middleware.js";
import { created, success } from "../utils/response.js";
import * as service from "../services/order.service.js";

const router = Router();

// Checkout publik (tanpa login)
router.post(
  "/",
  asyncHandler(async (req, res) => {
    created(res, await service.checkout(req.body), "Pesanan berhasil dibuat");
  })
);

// Pelacakan publik: kode pesanan + WhatsApp
router.get(
  "/track",
  asyncHandler(async (req, res) => {
    success(res, await service.track(req.query));
  })
);

export default router;