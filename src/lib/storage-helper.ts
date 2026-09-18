import "server-only";
import { randomUUID } from "node:crypto";
import { DeleteObjectCommand, PutObjectCommand } from "@aws-sdk/client-s3";
import { s3 } from "@/lib/s3";
import { normalizeLiaraEndpoint } from "@/lib/storage-config";

type StorageConfig = {
  endpoint: string;
  bucket: string;
  publicBaseUrl?: string;
};

export type UploadedProductImage = {
  key: string;
  url: string;
};

export const MAX_PRODUCT_IMAGE_BYTES = 10 * 1024 * 1024;
export const ALLOWED_PRODUCT_IMAGE_TYPES = [
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/avif",
  "image/gif",
] as const;

export class ProductImageError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ProductImageError";
  }
}

function getStorageConfig(): StorageConfig {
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

function getSafeExtension(fileName: string): string {
  const match = fileName.trim().match(/(\.[a-zA-Z0-9]{1,10})$/);
  return match?.[1].toLowerCase() ?? "";
}

function createProductImageKey(fileName: string, folder = "products"): string {
  const extension = getSafeExtension(fileName);
  return `${folder}/${Date.now()}-${randomUUID()}${extension}`;
}

export function getProductImageUrl(key: string): string {
  const normalizedKey = key.replace(/^\/+/, "");
  return new URL(
    normalizedKey,
    getProductImageBaseUrl(getStorageConfig()),
  ).toString();
}

export function validateProductImageFile(file: File): void {
  if (!file) {
    throw new ProductImageError("فایل تصویر انتخاب نشده است.");
  }

  if (file.size === 0) {
    throw new ProductImageError("فایل تصویر خالی است.");
  }

  if (file.size > MAX_PRODUCT_IMAGE_BYTES) {
    throw new ProductImageError("حجم تصویر نباید بیشتر از ۱۰ مگابایت باشد.");
  }

  if (
    file.type &&
    !(ALLOWED_PRODUCT_IMAGE_TYPES as readonly string[]).includes(file.type)
  ) {
    throw new ProductImageError(
      "فرمت تصویر مجاز نیست. از JPG، PNG، WebP، AVIF یا GIF استفاده کنید.",
    );
  }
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

function normalizeProductImageKey(key: string): string {
  const normalized = key.trim().replace(/^\/+/, "");

  if (
    !normalized ||
    normalized.includes("..") ||
    normalized.includes("\\") ||
    !normalized.startsWith("products/")
  ) {
    throw new ProductImageError("کلید تصویر معتبر نیست.");
  }

  return normalized;
}

export async function deleteProductImage(
  reference: string,
): Promise<{ deleted: boolean; skipped: boolean }> {
  const trimmedReference = reference.trim();
  if (!trimmedReference) {
    return { deleted: false, skipped: true };
  }

  const key = trimmedReference.includes("://")
    ? getProductImageKeyFromUrl(trimmedReference)
    : normalizeProductImageKey(trimmedReference);

  if (!key) {
    return { deleted: false, skipped: true };
  }

  const { bucket } = getStorageConfig();

  await s3.send(
    new DeleteObjectCommand({
      Bucket: bucket,
      Key: key,
    }),
  );

  return { deleted: true, skipped: false };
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
): Promise<UploadedProductImage> {
  const { bucket } = getStorageConfig();

  if (!file) {
    throw new Error("A product image file is required.");
  }

  if (file.size === 0) {
    throw new Error("Product image file is empty.");
  }

  const key = createProductImageKey(fileName, folder);
  const arrayBuffer = await file.arrayBuffer();
  const body = Buffer.from(arrayBuffer);

  try {
    await s3.send(
      new PutObjectCommand({
        Bucket: bucket,
        Key: key,
        Body: body,
        ContentType: file.type || "application/octet-stream",
      }),
    );
  } catch (error) {
    console.error("Product image upload failed:", error);
    throw new Error("Product image upload failed. Check Liara storage configuration and access.");
  }

  return {
    key,
    url: getProductImageUrl(key),
  };
}

/**
 * Uploads a replacement image, then removes the previous object when it is a
 * Liara-managed image. External URLs are left untouched.
 */
export async function replaceProductImage(
  file: File,
  fileName: string,
  previousReference?: string,
): Promise<UploadedProductImage> {
  const uploaded = await uploadProductImage(file, fileName);

  if (previousReference?.trim()) {
    try {
      await deleteProductImage(previousReference);
    } catch {
      // The new image is already safely uploaded; orphan cleanup is best-effort.
    }
  }

  return uploaded;
}
