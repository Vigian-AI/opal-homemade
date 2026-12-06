import { ApiError } from "../middlewares/error.middleware.js";
import * as repo from "../repositories/review.repository.js";

export const listByProduct = async (productId) => {
  const [reviews, summary] = await Promise.all([
    repo.listByProduct(productId),
    repo.ratingSummary(productId),
  ]);
  return { reviews, summary };
};

export const submit = async (productId, payload) => {
  const { customer_id, order_id, rating, comment } = payload;
  if (!customer_id) {
    throw new ApiError(400, "Customer ID wajib diisi");
  }
  const rate = Number(rating);
  if (!Number.isInteger(rate) || rate < 1 || rate > 5) {
    throw new ApiError(400, "Rating harus 1-5");
  }

  // If order_id provided, verify it belongs to the customer and is paid
  let purchase = null;
  if (order_id) {
    purchase = await repo.findVerifiedPurchaseByOrderId(order_id, customer_id, productId);
  } else {
    // Find any verified purchase for this product by this customer
    purchase = await repo.findVerifiedPurchaseByCustomer(customer_id, productId);
  }

  if (!purchase) {
    throw new ApiError(
      403,
      "Ulasan hanya untuk pembeli produk ini yang pembayarannya sudah lunas"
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