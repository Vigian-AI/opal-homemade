import { Router } from "express";
import { asyncHandler, ApiError } from "../middlewares/error.middleware.js";
import { authenticate } from "../middlewares/auth.middleware.js";
import { authorize } from "../middlewares/role.middleware.js";
import { uploadProductImage } from "../middlewares/upload.middleware.js";
import { requireFields } from "../validators/common.validator.js";
import { created, success } from "../utils/response.js";

import * as adminService from "../services/admin.service.js";
import * as orderService from "../services/order.service.js";
import * as productService from "../services/product.service.js";
import * as reviewService from "../services/review.service.js";

const router = Router();

// Semua endpoint admin butuh autentikasi.
router.use(authenticate);

// ---------- Dashboard ----------
router.get(
  "/dashboard",
  asyncHandler(async (req, res) => {
    success(res, await adminService.dashboard());
  })
);

// ---------- Laporan ----------
router.get(
  "/reports/sales",
  authorize("owner", "admin"),
  asyncHandler(async (req, res) => {
    success(res, await adminService.salesReport(Number(req.query.days) || 7));
  })
);

router.get(
  "/reports/finance",
  authorize("owner"),
  asyncHandler(async (req, res) => {
    success(res, await adminService.financeReport(req.query.from, req.query.to));
  })
);

// ---------- Pesanan ----------
router.get(
  "/orders",
  asyncHandler(async (req, res) => {
    const { status, payment_status, search, from, to } = req.query;
    success(res, await orderService.listOrders({ status, payment_status, search, from, to }));
  })
);

router.get(
  "/orders/:id",
  asyncHandler(async (req, res) => {
    success(res, await orderService.getOrderDetail(req.params.id));
  })
);

router.patch(
  "/orders/:id/status",
  authorize("owner", "admin", "cashier", "production", "delivery"),
  asyncHandler(async (req, res) => {
    requireFields(req.body, ["status"]);
    success(res, await adminService.updateOrderStatus(req.params.id, req.body.status, req.body.note, req.admin.id));
  })
);

// ---------- Produksi ----------
router.get(
  "/production/summary",
  authorize("owner", "admin", "production"),
  asyncHandler(async (req, res) => {
    success(res, await adminService.productionSummary(req.query.date));
  })
);

router.get(
  "/production/batches",
  authorize("owner", "admin", "production"),
  asyncHandler(async (req, res) => {
    success(res, await adminService.listProductionBatches());
  })
);

router.post(
  "/production/batches",
  authorize("owner", "admin", "production"),
  asyncHandler(async (req, res) => {
    requireFields(req.body, ["schedule_id", "batch_name"]);
    created(res, await adminService.createProductionBatch(req.body), "Batch produksi dibuat");
  })
);

// ---------- Pickup & Delivery ----------
router.get(
  "/deliveries",
  authorize("owner", "admin", "delivery"),
  asyncHandler(async (req, res) => {
    success(res, await adminService.listDeliveries());
  })
);

router.patch(
  "/deliveries/:id",
  authorize("owner", "admin", "delivery"),
  asyncHandler(async (req, res) => {
    const updated = await adminService.updateDelivery(req.params.id, req.body);
    if (!updated) throw new ApiError(404, "Pengiriman tidak ditemukan");
    success(res, updated);
  })
);

// ---------- Pelanggan ----------
router.get(
  "/customers",
  authorize("owner", "admin", "cashier"),
  asyncHandler(async (req, res) => {
    success(res, await adminService.listCustomers(req.query.search));
  })
);

// ---------- Pengeluaran ----------
router.get(
  "/expense-categories",
  authorize("owner"),
  asyncHandler(async (req, res) => {
    success(res, await adminService.listExpenseCategories());
  })
);

router.get(
  "/expenses",
  authorize("owner"),
  asyncHandler(async (req, res) => {
    success(res, await adminService.listExpenses({ from: req.query.from, to: req.query.to }));
  })
);

router.post(
  "/expenses",
  authorize("owner"),
  asyncHandler(async (req, res) => {
    requireFields(req.body, ["category_id", "description", "amount"]);
    created(res, await adminService.createExpense(req.body, req.admin.id), "Pengeluaran dicatat");
  })
);

// ---------- Pengaturan ----------
router.get(
  "/settings",
  authorize("owner"),
  asyncHandler(async (req, res) => {
    success(res, await adminService.listSettings());
  })
);

router.put(
  "/settings/:key",
  authorize("owner"),
  asyncHandler(async (req, res) => {
    success(res, await adminService.updateSettings(req.params.key, req.body.value));
  })
);

// ---------- Manajemen Kategori ----------
router.get(
  "/categories",
  asyncHandler(async (req, res) => {
    success(res, await productService.listAllCategories());
  })
);

router.post(
  "/categories",
  authorize("owner", "admin"),
  asyncHandler(async (req, res) => {
    requireFields(req.body, ["name"]);
    created(res, await productService.createCategory(req.body), "Kategori dibuat");
  })
);

router.patch(
  "/categories/:id",
  authorize("owner", "admin"),
  asyncHandler(async (req, res) => {
    success(res, await productService.updateCategory(req.params.id, req.body));
  })
);

router.delete(
  "/categories/:id",
  authorize("owner"),
  asyncHandler(async (req, res) => {
    await productService.deleteCategory(req.params.id);
    success(res, null, "Kategori dihapus");
  })
);

// ---------- Manajemen Produk ----------
router.get(
  "/products",
  asyncHandler(async (req, res) => {
    success(res, await productService.listProducts({ activeOnly: false, category: req.query.category, search: req.query.search }));
  })
);

router.post(
  "/products/upload-image",
  authorize("owner", "admin"),
  uploadProductImage,
  asyncHandler(async (req, res) => {
    const result = await productService.uploadStandaloneProductImage(
      req.file,
      req.body?.slug || req.body?.name
    );
    created(res, result, "Gambar produk diunggah ke Supabase Storage");
  })
);

router.post(
  "/products",
  authorize("owner", "admin"),
  uploadProductImage,
  asyncHandler(async (req, res) => {
    requireFields(req.body, ["name", "slug"]);
    created(res, await productService.createProduct(req.body, req.file), "Produk dibuat");
  })
);

router.patch(
  "/products/:id",
  authorize("owner", "admin"),
  uploadProductImage,
  asyncHandler(async (req, res) => {
    success(res, await productService.updateProduct(req.params.id, req.body, req.file));
  })
);

router.post(
  "/products/:id/image",
  authorize("owner", "admin"),
  uploadProductImage,
  asyncHandler(async (req, res) => {
    success(
      res,
      await productService.uploadProductImage(req.params.id, req.file),
      "Gambar produk diperbarui"
    );
  })
);

router.delete(
  "/products/:id",
  authorize("owner"),
  asyncHandler(async (req, res) => {
    await productService.deleteProduct(req.params.id);
    success(res, null, "Produk dihapus");
  })
);

// Varian
router.post(
  "/products/:id/variants",
  authorize("owner", "admin"),
  asyncHandler(async (req, res) => {
    requireFields(req.body, ["variant_name", "price"]);
    created(res, await productService.createVariant({ ...req.body, product_id: Number(req.params.id) }), "Varian dibuat");
  })
);

router.patch(
  "/variants/:id",
  authorize("owner", "admin"),
  asyncHandler(async (req, res) => {
    success(res, await productService.updateVariant(req.params.id, req.body));
  })
);

router.delete(
  "/variants/:id",
  authorize("owner"),
  asyncHandler(async (req, res) => {
    await productService.deleteVariant(req.params.id);
    success(res, null, "Varian dihapus");
  })
);

// ---------- Ulasan Produk ----------
router.get(
  "/reviews",
  asyncHandler(async (req, res) => {
    success(res, await reviewService.listAll());
  })
);

router.delete(
  "/reviews/:id",
  authorize("owner", "admin"),
  asyncHandler(async (req, res) => {
    await reviewService.remove(req.params.id);
    success(res, null, "Ulasan dihapus");
  })
);

export default router;