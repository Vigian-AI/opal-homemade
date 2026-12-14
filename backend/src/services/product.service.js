import { ApiError } from "../middlewares/error.middleware.js";
import * as repo from "../repositories/product.repository.js";
import {
  deleteProductImageByUrl,
  uploadProductImage as uploadToStorage,
} from "./storage.service.js";

const parseOptionalBool = (value) => {
  if (value === undefined) return undefined;
  if (typeof value === "boolean") return value;
  if (typeof value === "string") {
    const lower = value.trim().toLowerCase();
    if (lower === "true" || lower === "1") return true;
    if (lower === "false" || lower === "0") return false;
  }
  return Boolean(value);
};

const parseOptionalCategoryId = (value) => {
  if (value === undefined) return undefined;
  if (value === null || value === "" || value === "null") return null;
  const num = Number(value);
  return Number.isNaN(num) ? null : num;
};

export const listCategories = () => repo.listCategories();
export const listAllCategories = () => repo.listAllCategories();
export const createCategory = (data) => repo.createCategory(data);
export const updateCategory = (id, data) => repo.updateCategory(id, data);
export const deleteCategory = (id) => repo.deleteCategory(id);

export const listProducts = (filters) => repo.listProducts(filters);

export const getProduct = async (idOrSlug) => {
  const isSlug = typeof idOrSlug === "string" && Number.isNaN(Number(idOrSlug));
  const product = isSlug
    ? await repo.findProductBySlug(idOrSlug)
    : await repo.findProductById(Number(idOrSlug));
  if (!product) throw new ApiError(404, "Produk tidak ditemukan");
  return product;
};

export const createProduct = async (data, file) => {
  let uploaded = null;
  if (file) {
    uploaded = await uploadToStorage(file, data.slug || data.name);
  }

  try {
    return await repo.createProduct({
      category_id: parseOptionalCategoryId(data.category_id) ?? null,
      name: data.name,
      slug: data.slug,
      description: data.description || null,
      image_url: uploaded ? uploaded.url : data.image_url || null,
      is_featured: parseOptionalBool(data.is_featured) ?? false,
    });
  } catch (error) {
    if (uploaded?.url) {
      await deleteProductImageByUrl(uploaded.url);
    }
    throw error;
  }
};

export const updateProduct = async (id, data, file) => {
  const existing = await repo.findProductById(Number(id));
  if (!existing) throw new ApiError(404, "Produk tidak ditemukan");

  let uploaded = null;
  if (file) {
    uploaded = await uploadToStorage(file, data.slug || existing.slug || existing.name);
  }

  const removeImage = parseOptionalBool(data.remove_image) === true;
  const payload = {
    category_id: parseOptionalCategoryId(data.category_id),
    name: data.name,
    slug: data.slug,
    description: data.description === "" ? null : data.description,
    is_featured: parseOptionalBool(data.is_featured),
    is_active: parseOptionalBool(data.is_active),
  };

  if (uploaded) {
    payload.image_url = uploaded.url;
  } else if (removeImage) {
    payload.image_url = null;
  } else if (data.image_url !== undefined) {
    payload.image_url = data.image_url || null;
  }

  try {
    const updated = await repo.updateProduct(Number(id), payload);

    const oldUrl = existing.image_url;
    const newUrl = updated?.image_url ?? null;
    if (oldUrl && oldUrl !== newUrl) {
      await deleteProductImageByUrl(oldUrl);
    }

    return updated;
  } catch (error) {
    if (uploaded?.url) {
      await deleteProductImageByUrl(uploaded.url);
    }
    throw error;
  }
};

export const uploadProductImage = async (id, file) => {
  if (!file) throw new ApiError(400, "File gambar produk wajib diunggah");
  return updateProduct(id, {}, file);
};

export const uploadStandaloneProductImage = async (file, prefix) => {
  if (!file) throw new ApiError(400, "File gambar produk wajib diunggah");
  return uploadToStorage(file, prefix || "product");
};

export const deleteProduct = async (id) => {
  const existing = await repo.findProductById(Number(id));
  await repo.deleteProduct(Number(id));
  if (existing?.image_url) {
    await deleteProductImageByUrl(existing.image_url);
  }
};

export const createVariant = (data) => repo.createVariant(data);
export const updateVariant = (id, data) => repo.updateVariant(id, data);
export const deleteVariant = (id) => repo.deleteVariant(id);
