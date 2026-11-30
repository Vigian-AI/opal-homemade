import { Router } from "express";
import { asyncHandler } from "../middlewares/error.middleware.js";
import { authenticate } from "../middlewares/auth.middleware.js";
import { authorize } from "../middlewares/role.middleware.js";
import { uploadImage } from "../middlewares/upload.middleware.js";
import { created, success } from "../utils/response.js";
import * as service from "../services/payment.service.js";

const router = Router();

// Rekening bank toko (publik untuk ditampilkan di halaman pembayaran)
router.get(
  "/bank-accounts",
  asyncHandler(async (req, res) => {
    success(res, await service.listBankAccounts());
  })
);

router.post(
  "/bank-accounts",
  authenticate,
  authorize("owner", "admin"),
  asyncHandler(async (req, res) => {
    created(res, await service.createBankAccount(req.body), "Rekening ditambahkan");
  })
);

// Pelanggan unggah bukti transfer (publik)
router.post(
  "/",
  uploadImage,
  asyncHandler(async (req, res) => {
    created(res, await service.submitPayment(req.body, req.file), "Bukti pembayaran diunggah");
  })
);

// Admin: daftar pembayaran menunggu verifikasi
router.get(
  "/pending",
  authenticate,
  authorize("owner", "admin", "cashier"),
  asyncHandler(async (req, res) => {
    success(res, await service.listPending());
  })
);

router.get(
  "/:id",
  authenticate,
  authorize("owner", "admin", "cashier"),
  asyncHandler(async (req, res) => {
    success(res, await service.detail(req.params.id));
  })
);

router.patch(
  "/:id/verify",
  authenticate,
  authorize("owner", "admin", "cashier"),
  asyncHandler(async (req, res) => {
    const { status, note } = req.body;
    if (status === "approved") {
      success(res, await service.approve(req.params.id, req.admin.id, note), "Pembayaran disetujui");
    } else if (status === "rejected") {
      success(res, await service.reject(req.params.id, req.admin.id, note), "Pembayaran ditolak");
    } else {
      throw Object.assign(new Error("status harus approved atau rejected"), { statusCode: 400 });
    }
  })
);

export default router;