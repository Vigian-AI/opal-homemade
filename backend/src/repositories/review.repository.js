import { query } from "../config/database.js";

export const listByProduct = async (productId) => {
  const { rows } = await query(
    `SELECT r.id, r.author_name, r.rating, r.comment, r.is_verified, r.created_at,
       pv.variant_name
     FROM product_reviews r
     LEFT JOIN product_variants pv ON pv.id = r.variant_id
     WHERE r.product_id = $1
     ORDER BY r.created_at DESC`,
    [productId]
  );
  return rows;
};

export const ratingSummary = async (productId) => {
  const { rows } = await query(
    `SELECT COUNT(*)::int AS count,
       COALESCE(ROUND(AVG(rating)::numeric, 1), 0) AS average
     FROM product_reviews WHERE product_id = $1`,
    [productId]
  );
  return rows[0];
};

// Cari pesanan yang cocok (kode + whatsapp) dan memuat produk tsb, serta sudah lunas.
export const findVerifiedPurchase = async (orderCode, whatsapp, productId) => {
  const { rows } = await query(
    `SELECT o.id AS order_id, o.customer_id, oi.variant_id,
       oi.product_name, oi.variant_name, c.name AS customer_name
     FROM orders o
     JOIN customers c ON c.id = o.customer_id
     JOIN order_items oi ON oi.order_id = o.id
     JOIN product_variants pv ON pv.id = oi.variant_id
     WHERE o.order_code = $1
       AND c.whatsapp = $2
       AND pv.product_id = $3
       AND o.payment_status = 'paid'
     ORDER BY oi.id ASC
     LIMIT 1`,
    [orderCode, whatsapp, productId]
  );
  return rows[0] || null;
};

// Cari pembelian terverifikasi berdasarkan order_id dan customer_id
export const findVerifiedPurchaseByOrderId = async (orderId, customerId, productId) => {
  const { rows } = await query(
    `SELECT o.id AS order_id, o.customer_id, oi.variant_id,
       oi.product_name, oi.variant_name, c.name AS customer_name
     FROM orders o
     JOIN customers c ON c.id = o.customer_id
     JOIN order_items oi ON oi.order_id = o.id
     JOIN product_variants pv ON pv.id = oi.variant_id
     WHERE o.id = $1
       AND o.customer_id = $2
       AND pv.product_id = $3
       AND o.payment_status = 'paid'
     ORDER BY oi.id ASC
     LIMIT 1`,
    [orderId, customerId, productId]
  );
  return rows[0] || null;
};

// Cari pembelian terverifikasi mana pun oleh customer untuk produk ini
export const findVerifiedPurchaseByCustomer = async (customerId, productId) => {
  const { rows } = await query(
    `SELECT o.id AS order_id, o.customer_id, oi.variant_id,
       oi.product_name, oi.variant_name, c.name AS customer_name
     FROM orders o
     JOIN customers c ON c.id = o.customer_id
     JOIN order_items oi ON oi.order_id = o.id
     JOIN product_variants pv ON pv.id = oi.variant_id
     WHERE o.customer_id = $1
       AND pv.product_id = $2
       AND o.payment_status = 'paid'
     ORDER BY o.created_at DESC
     LIMIT 1`,
    [customerId, productId]
  );
  return rows[0] || null;
};

export const createReview = async (data) => {
  const { rows } = await query(
    `INSERT INTO product_reviews
     (product_id, order_id, customer_id, variant_id, author_name, rating, comment, is_verified)
     VALUES ($1,$2,$3,$4,$5,$6,$7,TRUE)
     RETURNING id, author_name, rating, comment, is_verified, created_at`,
    [data.product_id, data.order_id, data.customer_id, data.variant_id, data.author_name, data.rating, data.comment || null]
  );
  return rows[0];
};

export const listAll = async () => {
  const { rows } = await query(
    `SELECT r.*, p.name AS product_name
     FROM product_reviews r
     JOIN products p ON p.id = r.product_id
     ORDER BY r.created_at DESC`
  );
  return rows;
};

export const deleteReview = async (id) => {
  await query("DELETE FROM product_reviews WHERE id = $1", [id]);
};