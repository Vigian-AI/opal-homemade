import { Router } from "express";
import { asyncHandler } from "../middlewares/error.middleware.js";
import { success } from "../utils/response.js";
import * as service from "../services/product.service.js";

const router = Router();

router.get(
  "/",
  asyncHandler(async (req, res) => {
    success(res, await service.listCategories());
  })
);

export default router;