import { ApiError } from "../middlewares/error.middleware.js";
import { generateOrderCode, round2 } from "../utils/code.util.js";
import { getMinimumOrderDate } from "../utils/date.util.js";
import { normalizeWhatsapp } from "../validators/common.validator.js";
import * as repo from "../repositories/order.repository.js";
import * as scheduleRepo from "../repositories/schedule.repository.js";
import { getOperationalSettings } from "../repositories/settings.repository.js";

export const checkout = async (payload) => {
  const { items, customer_id, schedule_id, fulfillment_method, customer_note } = payload;

  if (!Array.isArray(items) || items.length === 0) {
    throw new ApiError(400, "Keranjang kosong, minimal 1 produk");
  }
  if (!["pickup", "delivery"].includes(fulfillment_method)) {
    throw new ApiError(400, "Metode penerimaan harus pickup atau delivery");
  }
  if (!customer_id) {
    throw new ApiError(400, "Customer ID wajib diisi");
  }

  const op = await getOperationalSettings();

  if (fulfillment_method === "pickup" && !op.allow_pickup) {
    throw new ApiError(400, "Layanan pickup sedang dinonaktifkan");
  }
  if (fulfillment_method === "delivery") {
    if (!op.allow_delivery) throw new ApiError(400, "Layanan delivery sedang dinonaktifkan");
    if (!payload.delivery?.address || !payload.delivery?.recipient_name) {
      throw new ApiError(400, "Data pengiriman (alamat & nama penerima) wajib diisi");
    }
  }

  const rules = await scheduleRepo.getPreorderRules();
  const minimumDays = rules.minimum_days ?? 3;
  const dpPercentage = rules.dp_percentage ?? 50;
  const expiryHours = rules.payment_expiry_hours ?? 2;
  const deliveryFee = fulfillment_method === "delivery" ? round2(op.delivery_fee) : 0;

  return repo.checkoutOrderRpc({
    customer_id: Number(customer_id),
    schedule_id: Number(schedule_id),
    fulfillment_method,
    items: items.map((item) => ({
      variant_id: Number(item.variant_id),
      quantity: Number(item.quantity),
    })),
    delivery: payload.delivery || null,
    customer_note: customer_note || null,
    order_code: generateOrderCode(),
    delivery_fee: deliveryFee,
    dp_percentage: dpPercentage,
    expiry_hours: expiryHours,
    minimum_date: getMinimumOrderDate(minimumDays),
    minimum_days: minimumDays,
  });
};

export const track = async ({ order_code, whatsapp }) => {
  if (!order_code || !whatsapp) throw new ApiError(400, "Kode pesanan & WhatsApp wajib diisi");
  const normalized = normalizeWhatsapp(whatsapp);
  const order = await repo.trackOrder(order_code, normalized);
  if (!order) throw new ApiError(404, "Pesanan tidak ditemukan atau data tidak cocok");
  return order;
};

export const listOrders = (filters) => repo.listOrders(filters);

export const getOrderDetail = async (id) => {
  const order = await repo.findOrderWithItems(id);
  if (!order) throw new ApiError(404, "Pesanan tidak ditemukan");
  return order;
};

// Dipanggil scheduler / cron untuk menandai pesanan kedaluwarsa & melepas kapasitas.
export const expireOverdueOrders = async () => repo.expireOverdueOrdersRpc();
