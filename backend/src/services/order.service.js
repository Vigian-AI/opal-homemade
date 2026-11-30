import { ApiError } from "../middlewares/error.middleware.js";
import { withTransaction } from "../config/database.js";
import { generateOrderCode, round2 } from "../utils/code.util.js";
import { assertPreOrderDate, addDays, todayJakarta } from "../utils/date.util.js";
import { normalizeWhatsapp, validateWhatsapp } from "../validators/common.validator.js";
import * as repo from "../repositories/order.repository.js";
import * as scheduleRepo from "../repositories/schedule.repository.js";
import { getOperationalSettings } from "../repositories/settings.repository.js";

// Ambil varian aktif beserta harga & nama produk dari DB (di dalam transaksi).
const loadVariants = async (client, items) => {
  const ids = items.map((i) => Number(i.variant_id));
  const { rows } = await client.query(
    `SELECT v.id AS variant_id, v.variant_name, v.price, v.is_active,
       p.id AS product_id, p.name AS product_name, p.is_active AS product_active
     FROM product_variants v JOIN products p ON p.id = v.product_id
     WHERE v.id = ANY($1::bigint[])`,
    [ids]
  );
  const map = new Map(rows.map((r) => [Number(r.variant_id), r]));
  return map;
};

export const checkout = async (payload) => {
  const { items, customer, schedule_id, fulfillment_method, customer_note } = payload;

  if (!Array.isArray(items) || items.length === 0) {
    throw new ApiError(400, "Keranjang kosong, minimal 1 produk");
  }
  if (!["pickup", "delivery"].includes(fulfillment_method)) {
    throw new ApiError(400, "Metode penerimaan harus pickup atau delivery");
  }
  if (!customer?.name || !customer?.whatsapp) {
    throw new ApiError(400, "Nama dan nomor WhatsApp wajib diisi");
  }

  const whatsapp = validateWhatsapp(customer.whatsapp);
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

  return withTransaction(async (client) => {
    // 1. Kunci baris jadwal untuk mencegah pemesanan ganda.
    const schedule = await scheduleRepo.findByIdForUpdate(client, schedule_id);
    if (!schedule || !schedule.is_active) {
      throw new ApiError(400, "Jadwal tidak tersedia");
    }
    if (schedule.reserved_orders >= schedule.capacity) {
      throw new ApiError(409, "Jadwal pada slot tersebut sudah penuh");
    }
    // 2. Validasi ulang H-N di server.
    assertPreOrderDate(schedule.schedule_date, minimumDays);

    // 3. Validasi produk & hitung subtotal dari harga DB.
    const variantMap = await loadVariants(client, items);
    let subtotal = 0;
    const resolvedItems = items.map((item) => {
      const v = variantMap.get(Number(item.variant_id));
      if (!v) throw new ApiError(400, `Varian produk tidak ditemukan: ${item.variant_id}`);
      if (!v.is_active || !v.product_active) {
        throw new ApiError(400, `Produk/varian tidak aktif: ${v.product_name}`);
      }
      const quantity = Number(item.quantity);
      if (!Number.isInteger(quantity) || quantity < 1) {
        throw new ApiError(400, "Jumlah produk minimal 1");
      }
      const lineSubtotal = round2(Number(v.price) * quantity);
      subtotal = round2(subtotal + lineSubtotal);
      return {
        variant_id: v.variant_id,
        product_name: v.product_name,
        variant_name: v.variant_name,
        quantity,
        unit_price: Number(v.price),
        subtotal: lineSubtotal,
      };
    });

    const deliveryFee = fulfillment_method === "delivery" ? round2(op.delivery_fee) : 0;
    const totalAmount = round2(subtotal + deliveryFee);
    const dpRequired = round2((totalAmount * dpPercentage) / 100);
    const orderCode = generateOrderCode();
    const expiresAt = new Date(Date.now() + expiryHours * 60 * 60 * 1000);

    // 4. Customer (reuse by whatsapp).
    const customerRow = await repo.findOrCreateCustomer(client, {
      name: customer.name,
      whatsapp,
      email: customer.email,
    });

    // 5. Simpan order.
    const order = await repo.insertOrder(client, {
      order_code: orderCode,
      customer_id: customerRow.id,
      schedule_id: schedule.id,
      fulfillment_method,
      subtotal,
      delivery_fee: deliveryFee,
      total_amount: totalAmount,
      dp_percentage: dpPercentage,
      dp_required: dpRequired,
      customer_note,
      expires_at: expiresAt,
    });

    // 6. Simpan item.
    for (const it of resolvedItems) {
      await repo.insertOrderItem(client, { order_id: order.id, ...it });
    }

    // 7. Delivery bila diperlukan.
    if (fulfillment_method === "delivery") {
      await repo.insertDelivery(client, {
        order_id: order.id,
        recipient_name: payload.delivery.recipient_name,
        recipient_phone: payload.delivery.recipient_phone || whatsapp,
        address: payload.delivery.address,
        city: payload.delivery.city,
        postal_code: payload.delivery.postal_code,
        delivery_fee: deliveryFee,
      });
    }

    // 8. Pesan kapasitas.
    await scheduleRepo.reserveSlot(client, schedule.id);

    // 9. Riwayat status awal.
    await repo.insertStatusHistory(client, {
      order_id: order.id,
      status: "waiting_payment",
      description: `Pesanan dibuat. DP wajib Rp${dpRequired} (${dpPercentage}%)`,
    });

    return {
      id: order.id,
      order_code: order.order_code,
      total_amount: order.total_amount,
      dp_required: order.dp_required,
      dp_percentage: order.dp_percentage,
      remaining_amount: order.remaining_amount,
      payment_status: order.payment_status,
      order_status: order.order_status,
      expires_at: order.expires_at,
      schedule: {
        date: schedule.schedule_date,
        start_time: schedule.start_time,
        end_time: schedule.end_time,
      },
      fulfillment_method,
    };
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
export const expireOverdueOrders = async () => {
  const expired = await repo.findExpiredOrders();
  let count = 0;
  for (const o of expired) {
    await withTransaction(async (client) => {
      const marked = await repo.markExpired(client, o.id);
      if (marked) {
        await scheduleRepo.releaseSlot(client, marked.schedule_id);
        await repo.insertStatusHistory(client, {
          order_id: o.id,
          status: "expired",
          description: "Pesanan kedaluwarsa karena pembayaran tidak diterima",
        });
        count++;
      }
    });
  }
  return count;
};