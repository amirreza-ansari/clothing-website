import "server-only";
import { randomUUID } from "node:crypto";
import { DeleteObjectCommand, PutObjectCommand } from "@aws-sdk/client-s3";
import { s3 } from "@/lib/s3";
import { connectDB } from "@/lib/db";
import { ProductModel } from "@/models/Product";
import { normalizeLiaraEndpoint } from "@/lib/storage-config";
import { ProductImageError } from "@/lib/image-upload-policy";
import { optimizeImageFile } from "@/lib/image-optimization";
import type { ImageOptimizationSettings } from "@/types/site-content";

export { ALLOWED_PRODUCT_IMAGE_TYPES, MAX_PRODUCT_IMAGE_BYTES, ProductImageError, validateProductImageFile } from "@/lib/image-upload-policy";

export type StorageConfig = {
  endpoint: string;
  bucket: string;
  publicBaseUrl?: string;
};

export type UploadedProductImage = {
  key: string;
  url: string;
  optimization: {
    originalBytes: number;
    optimizedBytes: number;
    savingsPercent: number;
    width: number;
    height: number;
    format: "webp" | "png" | "gif";
    targetBytes: number;
    targetMet: boolean;
  };
};

export function getStorageConfig(): StorageConfig {
  const endpoint = normalizeLiaraEndpoint(process.env.LIARA_ENDPOINT);
  const bucket = process.env.LIARA_BUCKET_NAME;
  const publicBaseUrl = normalizeLiaraEndpoint(
    process.env.LIARA_PUBLIC_BASE_URL,
  );
  const accessKey = process.env.LIARA_ACCESS_KEY;
  const secretKey = process.env.LIARA_SECRET_KEY;

  if (!endpoint || !bucket || !accessKey || !secretKey) {
    throw new Error(
      "Liara storage is not configured. Set LIARA_ENDPOINT, LIARA_BUCKET_NAME, LIARA_ACCESS_KEY, and LIARA_SECRET_KEY.",
    );
  }

  return { endpoint, bucket, publicBaseUrl };
}

function withTrailingSlash(value: string): string {
  return value.endsWith("/") ? value : `${value}/`;
}

function getProductImageBaseUrl({
  endpoint,
  bucket,
  publicBaseUrl,
}: StorageConfig): string {
  if (publicBaseUrl) {
    return withTrailingSlash(publicBaseUrl);
  }

  return new URL(`${bucket}/`, withTrailingSlash(endpoint)).toString();
}

function getProductImageBaseUrls(): URL[] {
  const config = getStorageConfig();
  const bases = [new URL(getProductImageBaseUrl(config))];

  if (config.publicBaseUrl) {
    bases.push(
      new URL(`${config.bucket}/`, withTrailingSlash(config.endpoint)),
    );
  }

  return bases.filter(
    (base, index, all) =>
      all.findIndex((candidate) => candidate.toString() === base.toString()) ===
      index,
  );
}

function getStorageBaseUrls(): URL[] {
  const config = getStorageConfig();
  const bases = [new URL(getProductImageBaseUrl(config))];
  if (config.publicBaseUrl) {
    bases.push(new URL(`${config.bucket}/`, withTrailingSlash(config.endpoint)));
  }
  return bases.filter(
    (base, index, all) =>
      all.findIndex((candidate) => candidate.toString() === base.toString()) === index,
  );
}

function getSafeExtension(fileName: string): string {
  const match = fileName.trim().match(/(\.[a-zA-Z0-9]{1,10})$/);
  return match?.[1].toLowerCase() ?? "";
}

function createProductImageKey(
  fileName: string,
  folder = "products",
  outputExtension?: string,
): string {
  const extension = outputExtension ?? getSafeExtension(fileName);
  return `${folder}/${Date.now()}-${randomUUID()}${extension}`;
}

export function getProductImageUrl(key: string): string {
  const normalizedKey = key.replace(/^\/+/, "");
  return new URL(
    normalizedKey,
    getProductImageBaseUrl(getStorageConfig()),
  ).toString();
}

export function getStorageObjectUrl(key: string): string {
  const normalizedKey = key.replace(/^\/+/, "");
  return new URL(normalizedKey, getProductImageBaseUrl(getStorageConfig())).toString();
}

export function getProductImageKeyFromUrl(url: string): string | null {
  try {
    const parsedUrl = new URL(url);

    for (const baseUrl of getProductImageBaseUrls()) {
      if (parsedUrl.origin !== baseUrl.origin) continue;

      const basePath = withTrailingSlash(baseUrl.pathname);
      if (!parsedUrl.pathname.startsWith(basePath)) continue;

      const key = parsedUrl.pathname.slice(basePath.length).replace(/^\/+/, "");
      if (key) return key;
    }

    return null;
  } catch {
    return null;
  }
}

export function getStorageObjectKeyFromUrl(url: string): string | null {
  try {
    const parsedUrl = new URL(url);
    for (const baseUrl of getStorageBaseUrls()) {
      if (parsedUrl.origin !== baseUrl.origin) continue;
      const basePath = withTrailingSlash(baseUrl.pathname);
      if (!parsedUrl.pathname.startsWith(basePath)) continue;
      const key = parsedUrl.pathname.slice(basePath.length).replace(/^\/+/, "");
      if (key) return key;
    }
    return null;
  } catch {
    return null;
  }
}

export async function deleteProductImage(
  reference: string,
): Promise<{ deleted: boolean; skipped: boolean }> {
  const trimmedReference = reference.trim();
  if (!trimmedReference) {
    return { deleted: false, skipped: true };
  }

  const key = trimmedReference.includes("://")
    ? getStorageObjectKeyFromUrl(trimmedReference)
    : trimmedReference;
  if (!key) return { deleted: false, skipped: true };
  const safeKey = normalizeStorageKey(key, ["products/"]);
  const references = [safeKey, trimmedReference, ...getStorageBaseUrls().map((base) =>
    new URL(safeKey, `${base.href.replace(/\/+$/, "")}/`).href,
  )];
  await connectDB();
  // Copies share image URLs. Removing an image from a form must never delete
  // a file still referenced by the original or another saved product.
  if (await ProductModel.exists({ images: { $in: references } })) {
    return { deleted: false, skipped: true };
  }

  return deleteStorageObject(trimmedReference, ["products/"]);
}

function normalizeStorageKey(key: string, prefixes: string[]): string {
  const normalized = key.trim().replace(/^\/+/, "");
  if (!normalized || normalized.includes("..") || normalized.includes("\\") || !prefixes.some((prefix) => normalized.startsWith(prefix))) {
    throw new ProductImageError("کلید فایل معتبر نیست.");
  }
  return normalized;
}

export async function deleteStorageObject(
  reference: string,
  prefixes: string[] = ["products/"],
): Promise<{ deleted: boolean; skipped: boolean }> {
  const trimmedReference = reference.trim();
  if (!trimmedReference) return { deleted: false, skipped: true };
  const key = trimmedReference.includes("://")
    ? getStorageObjectKeyFromUrl(trimmedReference)
    : trimmedReference;
  if (!key) return { deleted: false, skipped: true };
  const safeKey = normalizeStorageKey(key, prefixes);
  const { bucket } = getStorageConfig();
  await s3.send(new DeleteObjectCommand({ Bucket: bucket, Key: safeKey }));
  return { deleted: true, skipped: false };
}

export type UploadedStorageObject = {
  key: string;
  url: string;
  name: string;
  contentType: string;
  size: number;
};

const SUPPORT_FILE_TYPES = new Set([
  "application/pdf",
  "text/plain",
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/avif",
  "image/gif",
]);
const SUPPORT_MAX_FILE_BYTES = 15 * 1024 * 1024;

function safeFileName(name: string): string {
  return name.trim().replace(/[^\p{L}\p{N}._-]+/gu, "-").slice(0, 120) || "attachment";
}

function extensionForContentType(contentType: string, name: string): string {
  const fromName = name.match(/\.[a-zA-Z0-9]{1,8}$/)?.[0]?.toLowerCase();
  if (fromName) return fromName;
  return ({ "application/pdf": ".pdf", "text/plain": ".txt", "image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp", "image/gif": ".gif", "image/avif": ".avif" } as Record<string, string>)[contentType] ?? "";
}

export async function uploadSupportAttachment(
  file: File,
  settings?: Partial<ImageOptimizationSettings>,
): Promise<UploadedStorageObject> {
  if (!file || typeof file.arrayBuffer !== "function") throw new ProductImageError("فایل پیوست انتخاب نشده است.");
  if (!file.size || file.size > SUPPORT_MAX_FILE_BYTES) throw new ProductImageError("حجم فایل پیوست نباید بیشتر از ۱۵ مگابایت باشد.");
  if (!SUPPORT_FILE_TYPES.has(file.type.toLowerCase())) throw new ProductImageError("این نوع فایل برای پشتیبانی مجاز نیست. تصویر، PDF یا فایل متنی انتخاب کنید.");
  const { bucket } = getStorageConfig();
  const image = file.type.toLowerCase().startsWith("image/");
  const optimized = image ? await optimizeImageFile(file, settings) : null;
  const body = optimized?.body ?? Buffer.from(await file.arrayBuffer());
  const contentType = optimized?.contentType ?? file.type.toLowerCase();
  const name = safeFileName(file.name);
  const key = `support/${Date.now()}-${randomUUID()}${optimized?.extension ?? extensionForContentType(contentType, name)}`;
  await s3.send(new PutObjectCommand({ Bucket: bucket, Key: key, Body: body, ContentType: contentType, Metadata: { originalname: encodeURIComponent(name) } }));
  return { key, url: getStorageObjectUrl(key), name, contentType, size: body.byteLength };
}

/**
 * Uploads a product image to the Liara Object Storage bucket.
 *
 * The returned `url` is the permanent public URL and requires the bucket
 * access level to be set to public in the Liara console.
 */
export async function uploadProductImage(
  file: File,
  fileName: string,
  folder: "products" | "content" = "products",
  settings?: Partial<ImageOptimizationSettings>,
  options: { whiteBackground?: boolean } = {},
): Promise<UploadedProductImage> {
  const { bucket } = getStorageConfig();

  if (!file) {
    throw new Error("A product image file is required.");
  }

  const optimized = await optimizeImageFile(file, settings, options);
  const key = createProductImageKey(fileName, folder, optimized.extension);

  try {
    await s3.send(
      new PutObjectCommand({
        Bucket: bucket,
        Key: key,
        Body: optimized.body,
        ContentType: optimized.contentType,
      }),
    );
  } catch (error) {
    console.error("Product image upload failed:", error);
    throw new Error("Product image upload failed. Check Liara storage configuration and access.");
  }

  return {
    key,
    url: getProductImageUrl(key),
    optimization: {
      originalBytes: optimized.originalBytes,
      optimizedBytes: optimized.optimizedBytes,
      savingsPercent: optimized.savingsPercent,
      width: optimized.width,
      height: optimized.height,
      format: optimized.contentType.slice("image/".length) as "webp" | "png" | "gif",
      targetBytes: optimized.targetBytes,
      targetMet: optimized.targetMet,
    },
  };
}

/**
 * Uploads a replacement image, then removes the previous Liara-managed object
 * only if no saved product references it. External URLs are left untouched.
 */
export async function replaceProductImage(
  file: File,
  fileName: string,
  previousReference?: string,
  settings?: Partial<ImageOptimizationSettings>,
): Promise<UploadedProductImage> {
  const uploaded = await uploadProductImage(file, fileName, "products", settings);

  if (previousReference?.trim()) {
    try {
      await deleteProductImage(previousReference);
    } catch {
      // The new image is already safely uploaded; orphan cleanup is best-effort.
    }
  }

  return uploaded;
}
