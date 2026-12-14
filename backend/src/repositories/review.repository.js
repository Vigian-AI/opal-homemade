import { supabase, unwrap } from "../config/database.js";

export const listByProduct = async (productId) => {
  const rows = unwrap(
    await supabase
      .from("product_reviews")
      .select(
        "id, author_name, rating, comment, is_verified, created_at, product_variants(variant_name)"
      )
      .eq("product_id", productId)
      .order("created_at", { ascending: false })
  );

  return rows.map(({ product_variants, ...rest }) => ({
    ...rest,
    variant_name: product_variants?.variant_name ?? null,
  }));
};

export const ratingSummary = async (productId) => {
  const rows = unwrap(
    await supabase
      .from("product_reviews")
      .select("rating")
      .eq("product_id", productId)
  );

  const count = rows.length;
  if (count === 0) return { count: 0, average: 0 };

  const sum = rows.reduce((acc, r) => acc + Number(r.rating), 0);
  const average = Math.round((sum / count) * 10) / 10;
  return { count, average };
};

const extractVerifiedPurchase = (orders, productId) => {
  const targetId = Number(productId);
  for (const o of orders) {
    const items = (o.order_items || []).sort((a, b) => Number(a.id) - Number(b.id));
    for (const oi of items) {
      if (Number(oi.product_variants?.product_id) === targetId) {
        return {
          order_id: o.id,
          customer_id: o.customer_id,
          variant_id: oi.variant_id,
          product_name: oi.product_name,
          variant_name: oi.variant_name,
          customer_name: o.customers?.name ?? null,
        };
      }
    }
  }
  return null;
};

// Cari pesanan yang cocok (kode + whatsapp) dan memuat produk tsb, serta sudah lunas.
export const findVerifiedPurchase = async (orderCode, whatsapp, productId) => {
  const rows = unwrap(
    await supabase
      .from("orders")
      .select(
        `id, customer_id, created_at,
         customers!inner(name, whatsapp),
         order_items!inner(id, variant_id, product_name, variant_name, product_variants!inner(product_id))`
      )
      .eq("order_code", orderCode)
      .eq("customers.whatsapp", whatsapp)
      .eq("payment_status", "paid")
      .eq("order_items.product_variants.product_id", Number(productId))
  );

  return extractVerifiedPurchase(rows, productId);
};

// Cari pembelian terverifikasi berdasarkan order_id dan customer_id
export const findVerifiedPurchaseByOrderId = async (orderId, customerId, productId) => {
  const rows = unwrap(
    await supabase
      .from("orders")
      .select(
        `id, customer_id, created_at,
         customers!inner(name),
         order_items!inner(id, variant_id, product_name, variant_name, product_variants!inner(product_id))`
      )
      .eq("id", Number(orderId))
      .eq("customer_id", Number(customerId))
      .eq("payment_status", "paid")
      .eq("order_items.product_variants.product_id", Number(productId))
  );

  return extractVerifiedPurchase(rows, productId);
};

// Cari pembelian terverifikasi mana pun oleh customer untuk produk ini
export const findVerifiedPurchaseByCustomer = async (customerId, productId) => {
  const rows = unwrap(
    await supabase
      .from("orders")
      .select(
        `id, customer_id, created_at,
         customers!inner(name),
         order_items!inner(id, variant_id, product_name, variant_name, product_variants!inner(product_id))`
      )
      .eq("customer_id", Number(customerId))
      .eq("payment_status", "paid")
      .eq("order_items.product_variants.product_id", Number(productId))
      .order("created_at", { ascending: false })
  );

  return extractVerifiedPurchase(rows, productId);
};

export const createReview = async (data) =>
  unwrap(
    await supabase
      .from("product_reviews")
      .insert({
        product_id: data.product_id,
        order_id: data.order_id,
        customer_id: data.customer_id,
        variant_id: data.variant_id,
        author_name: data.author_name,
        rating: data.rating,
        comment: data.comment || null,
        is_verified: true,
      })
      .select("id, author_name, rating, comment, is_verified, created_at")
      .single()
  );

export const listAll = async () => {
  const rows = unwrap(
    await supabase
      .from("product_reviews")
      .select("*, products(name)")
      .order("created_at", { ascending: false })
  );

  return rows.map(({ products, ...rest }) => ({
    ...rest,
    product_name: products?.name ?? null,
  }));
};

export const deleteReview = async (id) => {
  unwrap(await supabase.from("product_reviews").delete().eq("id", id));
};
