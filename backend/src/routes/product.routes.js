import { Router } from "express";
import { asyncHandler } from "../middlewares/error.middleware.js";
import { authenticateCustomer } from "../middlewares/customerAuth.middleware.js";
import { requireFields } from "../validators/common.validator.js";
import { created, success } from "../utils/response.js";
import * as service from "../services/product.service.js";
import * as reviewService from "../services/review.service.js";

const router = Router();

router.get(
  "/",
  asyncHandler(async (req, res) => {
    const { category, featured, search } = req.query;
    const data = await service.listProducts({
      category,
      featured: featured === undefined ? undefined : featured === "true",
      search,
    });
    success(res, data);
  })
);

router.get(
  "/:idOrSlug",
  asyncHandler(async (req, res) => {
    success(res, await service.getProduct(req.params.idOrSlug));
  })
);

// Ulasan produk (publik - bisa dilihat semua)
router.get(
  "/:idOrSlug/reviews",
  asyncHandler(async (req, res) => {
    const product = await service.getProduct(req.params.idOrSlug);
    success(res, await reviewService.listByProduct(product.id));
  })
);

// Submit ulasan - requires customer authentication
router.post(
  "/:idOrSlug/reviews",
  authenticateCustomer,
  asyncHandler(async (req, res) => {
    const product = await service.getProduct(req.params.idOrSlug);
    created(res, await reviewService.submit(product.id, { ...req.body, customer_id: req.customer.id }), "Ulasan ditambahkan");
  })
);

export default router;