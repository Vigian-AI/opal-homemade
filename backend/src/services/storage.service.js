import crypto from "node:crypto";
import path from "node:path";
import { supabase } from "../config/database.js";
import { env } from "../config/env.js";
import { ApiError } from "../middlewares/error.middleware.js";

const ALLOWED_MIME_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB

const MIME_TO_EXT = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
};

let bucketReadyPromise = null;

export const getProductBucketName = () => env.SUPABASE_PRODUCT_BUCKET;

export const ensureProductBucket = async () => {
  if (!bucketReadyPromise) {
    bucketReadyPromise = (async () => {
      const bucket = getProductBucketName();
      const { data: existing, error: getError } =
        await supabase.storage.getBucket(bucket);

      if (existing && !getError) {
        if (!existing.public) {
          await supabase.storage.updateBucket(bucket, {
            public: true,
            allowedMimeTypes: ALLOWED_MIME_TYPES,
            fileSizeLimit: MAX_FILE_SIZE,
          });
        }
        return bucket;
      }

      const { error: createError } = await supabase.storage.createBucket(bucket, {
        public: true,
        allowedMimeTypes: ALLOWED_MIME_TYPES,
        fileSizeLimit: MAX_FILE_SIZE,
      });

      // Abaikan jika bucket baru saja dibuat oleh request paralel lain
      if (
        createError &&
        !/already exists/i.test(createError.message || "")
      ) {
        throw new ApiError(
          500,
          `Gagal menyiapkan bucket Supabase Storage (${bucket})`,
          createError.message
        );
      }

      return bucket;
    })().catch((err) => {
      bucketReadyPromise = null;
      throw err;
    });
  }

  return bucketReadyPromise;
};

const sanitizePrefix = (value) =>
  String(value || "product")
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60) || "product";

export const uploadProductImage = async (file, prefix = "product") => {
  if (!file || !file.buffer) {
    throw new ApiError(400, "File gambar produk tidak ditemukan");
  }

  const bucket = await ensureProductBucket();
  const extFromName = path.extname(file.originalname || "").toLowerCase();
  const ext =
    [".jpg", ".jpeg", ".png", ".webp"].includes(extFromName)
      ? extFromName
      : MIME_TO_EXT[file.mimetype] || ".jpg";

  const safePrefix = sanitizePrefix(prefix);
  const uniqueId = `${Date.now()}-${crypto.randomBytes(4).toString("hex")}`;
  const objectPath = `products/${safePrefix}-${uniqueId}${ext}`;

  const { error: uploadError } = await supabase.storage
    .from(bucket)
    .upload(objectPath, file.buffer, {
      contentType: file.mimetype,
      cacheControl: "3600",
      upsert: false,
    });

  if (uploadError) {
    throw new ApiError(
      500,
      "Gagal mengunggah gambar produk ke Supabase Storage",
      uploadError.message
    );
  }

  const { data } = supabase.storage.from(bucket).getPublicUrl(objectPath);

  return {
    bucket,
    path: objectPath,
    url: data.publicUrl,
  };
};

export const extractStoragePathFromUrl = (imageUrl) => {
  if (!imageUrl || typeof imageUrl !== "string") return null;
  const bucket = getProductBucketName();
  const marker = `/storage/v1/object/public/${bucket}/`;
  const idx = imageUrl.indexOf(marker);
  if (idx === -1) return null;

  const rawPath = imageUrl.slice(idx + marker.length).split("?")[0];
  return rawPath ? decodeURIComponent(rawPath) : null;
};

export const deleteProductImageByUrl = async (imageUrl) => {
  const objectPath = extractStoragePathFromUrl(imageUrl);
  if (!objectPath) return false;

  try {
    const bucket = getProductBucketName();
    const { error } = await supabase.storage.from(bucket).remove([objectPath]);
    if (error) {
      console.warn(
        `Gagal menghapus gambar lama dari Supabase Storage (${objectPath}):`,
        error.message
      );
      return false;
    }
    return true;
  } catch (err) {
    console.warn("Error saat menghapus gambar dari Supabase Storage:", err.message);
    return false;
  }
};
