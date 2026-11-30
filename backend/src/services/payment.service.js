import { ApiError } from "../middlewares/error.middleware.js";
import { withTransaction } from "../config/database.js";
import * as repo from "../repositories/payment.repository.js";
import { findOrderById } from "../repositories/order.repository.js";

export const listBankAccounts = () => repo.listBankAccounts();
export const createBankAccount = (data) => repo.createBankAccount(data);
export const listPending = () => repo.listPendingPayments();

export const submitPayment = async (payload, file) => {
  const { order_id, payment_type, amount, bank_account_id, transfer_reference } = payload;
  if (!order_id || !payment_type || !amount) {
    throw new ApiError(400, "order_id, payment_type, dan amount wajib diisi");
  }
  if (!["dp", "settlement"].includes(payment_type)) {
    throw new ApiError(400, "payment_type harus dp atau settlement");
  }
  if (!file) throw new ApiError(400, "Bukti transfer wajib diunggah");

  const order = await findOrderById(order_id);
  if (!order) throw new ApiError(404, "Pesanan tidak ditemukan");
  if (["cancelled", "expired"].includes(order.order_status)) {
    throw new ApiError(400, "Pesanan tidak dapat dibayar (dibatalkan/kedaluwarsa)");
  }
  if (Number(amount) <= 0 || Number(amount) > Number(order.remaining_amount)) {
    throw new ApiError(400, `Nominal tidak valid. Sisa tagihan Rp${order.remaining_amount}`);
  }

  const proofImage = `/uploads/${file.filename}`;

  return withTransaction(async (client) => {
    const payment = await repo.insertPayment(client, {
      order_id: Number(order_id),
      bank_account_id,
      payment_type,
      amount,
      proof_image: proofImage,
      transfer_reference,
    });
    await repo.markWaitingVerificationTx(client, Number(order_id));
    return payment;
  });
};

export const approve = async (paymentId, adminId, note) =>
  withTransaction((client) => repo.approvePaymentTx(client, { paymentId, adminId, note }));

export const reject = async (paymentId, adminId, note) =>
  withTransaction((client) => repo.rejectPaymentTx(client, { paymentId, adminId, note }));

export const detail = async (id) => {
  const payment = await repo.findPaymentById(id);
  if (!payment) throw new ApiError(404, "Pembayaran tidak ditemukan");
  return payment;
};