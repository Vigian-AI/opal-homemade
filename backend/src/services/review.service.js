import { ApiError } from "../middlewares/error.middleware.js";
import { normalizeWhatsapp } from "../validators/common.validator.js";
import * as repo from "../repositories/review.repository.js";

export const listByProduct = async (productId) => {
  const [reviews, summary] = await Promise.all([
    repo.listByProduct(productId),
    repo.ratingSummary(productId),
  ]);
  return { reviews, summary };
};

export const submit = async (productId, payload) => {
  const { order_code, whatsapp, rating, comment } = payload;
  if (!order_code || !whatsapp) {
    throw new ApiError(400, "Kode pesanan dan nomor WhatsApp wajib diisi");
  }
  const rate = Number(rating);
  if (!Number.isInteger(rate) || rate < 1 || rate > 5) {
    throw new ApiError(400, "Rating harus 1-5");
  }

  const whatsappNorm = normalizeWhatsapp(whatsapp);
  const purchase = await repo.findVerifiedPurchase(order_code, whatsappNorm, productId);
  if (!purchase) {
    throw new ApiError(
      403,
      "Ulasan hanya untuk pembeli produk ini yang pembayarannya sudah lunas (kode pesanan & WhatsApp harus cocok)"
    );
  }

  return repo.createReview({
    product_id: productId,
    order_id: purchase.order_id,
    customer_id: purchase.customer_id,
    variant_id: purchase.variant_id,
    author_name: purchase.customer_name,
    rating: rate,
    comment,
  });
};

export const listAll = () => repo.listAll();
export const remove = (id) => repo.deleteReview(id);