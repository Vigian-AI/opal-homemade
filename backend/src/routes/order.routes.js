import { Router } from "express";
import { asyncHandler } from "../middlewares/error.middleware.js";
import { authenticateCustomer } from "../middlewares/customerAuth.middleware.js";
import { created, success } from "../utils/response.js";
import * as service from "../services/order.service.js";

const router = Router();

// Checkout - requires customer authentication
router.post(
  "/",
  authenticateCustomer,
  asyncHandler(async (req, res) => {
    const payload = { ...req.body, customer_id: req.customer.id };
    created(res, await service.checkout(payload), "Pesanan berhasil dibuat");
  })
);

// Pelacakan pesanan (khusus pelanggan yang login)
router.get(
  "/track",
  authenticateCustomer,
  asyncHandler(async (req, res) => {
    success(res, await service.track(req.query));
  })
);

// Get customer's own orders
router.get(
  "/my-orders",
  authenticateCustomer,
  asyncHandler(async (req, res) => {
    success(res, await service.listOrders({ customer_id: req.customer.id }));
  })
);

export default router;