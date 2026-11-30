import { Router } from "express";
import { asyncHandler } from "../middlewares/error.middleware.js";
import { requireFields } from "../validators/common.validator.js";
import { success } from "../utils/response.js";
import * as service from "../services/product.service.js";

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

export default router;