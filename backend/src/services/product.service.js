import { ApiError } from "../middlewares/error.middleware.js";
import * as repo from "../repositories/product.repository.js";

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

export const createProduct = (data) => repo.createProduct(data);
export const updateProduct = (id, data) => repo.updateProduct(id, data);
export const deleteProduct = (id) => repo.deleteProduct(id);

export const createVariant = (data) => repo.createVariant(data);
export const updateVariant = (id, data) => repo.updateVariant(id, data);
export const deleteVariant = (id) => repo.deleteVariant(id);