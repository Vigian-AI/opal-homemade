import { query } from "../config/database.js";

export const listCategories = async () => {
  const { rows } = await query(
    "SELECT * FROM categories WHERE is_active = TRUE ORDER BY name ASC"
  );
  return rows;
};

export const listAllCategories = async () => {
  const { rows } = await query("SELECT * FROM categories ORDER BY name ASC");
  return rows;
};

export const createCategory = async ({ name, description }) => {
  const { rows } = await query(
    `INSERT INTO categories (name, description) VALUES ($1, $2)
     RETURNING *`,
    [name, description || null]
  );
  return rows[0];
};

export const updateCategory = async (id, { name, description, is_active }) => {
  const { rows } = await query(
    `UPDATE categories SET name = COALESCE($2, name),
       description = COALESCE($3, description),
       is_active = COALESCE($4, is_active)
     WHERE id = $1 RETURNING *`,
    [id, name, description, is_active]
  );
  return rows[0];
};

export const deleteCategory = async (id) => {
  await query("DELETE FROM categories WHERE id = $1", [id]);
};

export const listProducts = async ({ category, featured, search, activeOnly = true }) => {
  const params = [];
  const where = [];
  if (activeOnly) where.push("p.is_active = TRUE");
  if (category) {
    params.push(category);
    where.push(`c.name = $${params.length}`);
  }
  if (featured !== undefined) {
    params.push(featured);
    where.push(`p.is_featured = $${params.length}`);
  }
  if (search) {
    params.push(`%${search}%`);
    where.push(`p.name ILIKE $${params.length}`);
  }
  const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";
  const { rows } = await query(
    `SELECT p.*, c.name AS category_name,
       COALESCE(json_agg(json_build_object(
         'id', v.id, 'variant_name', v.variant_name, 'price', v.price, 'is_active', v.is_active
       ) ORDER BY v.price) FILTER (WHERE v.id IS NOT NULL), '[]') AS variants
     FROM products p
     LEFT JOIN categories c ON c.id = p.category_id
     LEFT JOIN product_variants v ON v.product_id = p.id
     ${whereSql}
     GROUP BY p.id, c.name
     ORDER BY p.is_featured DESC, p.created_at DESC`,
    params
  );
  return rows;
};

export const findProductById = async (id) => {
  const { rows } = await query(
    `SELECT p.*, c.name AS category_name,
       COALESCE(json_agg(json_build_object(
         'id', v.id, 'variant_name', v.variant_name, 'price', v.price, 'is_active', v.is_active
       ) ORDER BY v.price) FILTER (WHERE v.id IS NOT NULL), '[]') AS variants
     FROM products p
     LEFT JOIN categories c ON c.id = p.category_id
     LEFT JOIN product_variants v ON v.product_id = p.id
     WHERE p.id = $1
     GROUP BY p.id, c.name`,
    [id]
  );
  return rows[0] || null;
};

export const findProductBySlug = async (slug) => {
  const { rows } = await query(
    `SELECT p.*, c.name AS category_name,
       COALESCE(json_agg(json_build_object(
         'id', v.id, 'variant_name', v.variant_name, 'price', v.price, 'is_active', v.is_active
       ) ORDER BY v.price) FILTER (WHERE v.id IS NOT NULL), '[]') AS variants
     FROM products p
     LEFT JOIN categories c ON c.id = p.category_id
     LEFT JOIN product_variants v ON v.product_id = p.id
     WHERE p.slug = $1
     GROUP BY p.id, c.name`,
    [slug]
  );
  return rows[0] || null;
};

export const createProduct = async (data) => {
  const { category_id, name, slug, description, image_url, is_featured } = data;
  const { rows } = await query(
    `INSERT INTO products (category_id, name, slug, description, image_url, is_featured)
     VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
    [category_id || null, name, slug, description || null, image_url || null, Boolean(is_featured)]
  );
  return rows[0];
};

export const updateProduct = async (id, data) => {
  const { category_id, name, slug, description, image_url, is_featured, is_active } = data;
  const { rows } = await query(
    `UPDATE products SET
       category_id = COALESCE($2, category_id),
       name = COALESCE($3, name),
       slug = COALESCE($4, slug),
       description = COALESCE($5, description),
       image_url = COALESCE($6, image_url),
       is_featured = COALESCE($7, is_featured),
       is_active = COALESCE($8, is_active),
       updated_at = NOW()
     WHERE id = $1 RETURNING *`,
    [id, category_id, name, slug, description, image_url, is_featured, is_active]
  );
  return rows[0];
};

export const deleteProduct = async (id) => {
  await query("DELETE FROM products WHERE id = $1", [id]);
};

export const createVariant = async ({ product_id, variant_name, price }) => {
  const { rows } = await query(
    `INSERT INTO product_variants (product_id, variant_name, price)
     VALUES ($1, $2, $3) RETURNING *`,
    [product_id, variant_name, price]
  );
  return rows[0];
};

export const updateVariant = async (id, { variant_name, price, is_active }) => {
  const { rows } = await query(
    `UPDATE product_variants SET variant_name = COALESCE($2, variant_name),
       price = COALESCE($3, price), is_active = COALESCE($4, is_active)
     WHERE id = $1 RETURNING *`,
    [id, variant_name, price, is_active]
  );
  return rows[0];
};

export const deleteVariant = async (id) => {
  await query("DELETE FROM product_variants WHERE id = $1", [id]);
};

export const findVariantById = async (id) => {
  const { rows } = await query(
    `SELECT v.*, p.is_active AS product_active
     FROM product_variants v JOIN products p ON p.id = v.product_id
     WHERE v.id = $1`,
    [id]
  );
  return rows[0] || null;
};