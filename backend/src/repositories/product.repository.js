import { supabase, unwrap } from "../config/database.js";

const mapProduct = (row) => {
  if (!row) return null;
  const { categories, product_variants, ...rest } = row;
  const variants = Array.isArray(product_variants)
    ? [...product_variants].sort((a, b) => Number(a.price) - Number(b.price))
    : [];
  return {
    ...rest,
    category_name: categories?.name ?? null,
    variants,
  };
};

export const listCategories = async () =>
  unwrap(
    await supabase
      .from("categories")
      .select("*")
      .eq("is_active", true)
      .order("name", { ascending: true })
  );

export const listAllCategories = async () =>
  unwrap(
    await supabase
      .from("categories")
      .select("*")
      .order("name", { ascending: true })
  );

export const createCategory = async ({ name, description }) =>
  unwrap(
    await supabase
      .from("categories")
      .insert({ name, description: description || null })
      .select("*")
      .single()
  );

export const updateCategory = async (id, { name, description, is_active }) => {
  const updates = {};
  if (name !== undefined) updates.name = name;
  if (description !== undefined) updates.description = description;
  if (is_active !== undefined) updates.is_active = is_active;

  return unwrap(
    await supabase
      .from("categories")
      .update(updates)
      .eq("id", id)
      .select("*")
      .maybeSingle()
  );
};

export const deleteCategory = async (id) => {
  unwrap(await supabase.from("categories").delete().eq("id", id));
};

export const listProducts = async ({ category, featured, search, activeOnly = true }) => {
  const categoryJoin = category ? "categories!inner(name)" : "categories(name)";
  let req = supabase
    .from("products")
    .select(
      `*, ${categoryJoin}, product_variants(id, variant_name, price, is_active)`
    );

  if (activeOnly) req = req.eq("is_active", true);
  if (category) req = req.eq("categories.name", category);
  if (featured !== undefined) req = req.eq("is_featured", featured);
  if (search) req = req.ilike("name", `%${search}%`);

  req = req
    .order("is_featured", { ascending: false })
    .order("created_at", { ascending: false });

  const rows = unwrap(await req);
  return rows.map(mapProduct);
};

export const findProductById = async (id) => {
  const row = unwrap(
    await supabase
      .from("products")
      .select("*, categories(name), product_variants(id, variant_name, price, is_active)")
      .eq("id", id)
      .maybeSingle()
  );
  return mapProduct(row);
};

export const findProductBySlug = async (slug) => {
  const row = unwrap(
    await supabase
      .from("products")
      .select("*, categories(name), product_variants(id, variant_name, price, is_active)")
      .eq("slug", slug)
      .maybeSingle()
  );
  return mapProduct(row);
};

export const createProduct = async (data) => {
  const { category_id, name, slug, description, image_url, is_featured } = data;
  return unwrap(
    await supabase
      .from("products")
      .insert({
        category_id: category_id || null,
        name,
        slug,
        description: description || null,
        image_url: image_url || null,
        is_featured: Boolean(is_featured),
      })
      .select("*")
      .single()
  );
};

export const updateProduct = async (id, data) => {
  const { category_id, name, slug, description, image_url, is_featured, is_active } = data;
  const updates = { updated_at: new Date().toISOString() };
  if (category_id !== undefined) updates.category_id = category_id;
  if (name !== undefined) updates.name = name;
  if (slug !== undefined) updates.slug = slug;
  if (description !== undefined) updates.description = description;
  if (image_url !== undefined) updates.image_url = image_url;
  if (is_featured !== undefined) updates.is_featured = is_featured;
  if (is_active !== undefined) updates.is_active = is_active;

  return unwrap(
    await supabase
      .from("products")
      .update(updates)
      .eq("id", id)
      .select("*")
      .maybeSingle()
  );
};

export const deleteProduct = async (id) => {
  unwrap(await supabase.from("products").delete().eq("id", id));
};

export const createVariant = async ({ product_id, variant_name, price }) =>
  unwrap(
    await supabase
      .from("product_variants")
      .insert({ product_id, variant_name, price })
      .select("*")
      .single()
  );

export const updateVariant = async (id, { variant_name, price, is_active }) => {
  const updates = {};
  if (variant_name !== undefined) updates.variant_name = variant_name;
  if (price !== undefined) updates.price = price;
  if (is_active !== undefined) updates.is_active = is_active;

  return unwrap(
    await supabase
      .from("product_variants")
      .update(updates)
      .eq("id", id)
      .select("*")
      .maybeSingle()
  );
};

export const deleteVariant = async (id) => {
  unwrap(await supabase.from("product_variants").delete().eq("id", id));
};

export const findVariantById = async (id) => {
  const row = unwrap(
    await supabase
      .from("product_variants")
      .select("*, products(is_active)")
      .eq("id", id)
      .maybeSingle()
  );
  if (!row) return null;
  const { products, ...rest } = row;
  return {
    ...rest,
    product_active: products?.is_active ?? false,
  };
};
