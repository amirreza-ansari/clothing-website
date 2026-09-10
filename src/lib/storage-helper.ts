import "server-only";
import { randomUUID } from "node:crypto";
import { PutObjectCommand } from "@aws-sdk/client-s3";
import { s3 } from "@/lib/s3";

type StorageConfig = {
  endpoint: string;
  bucket: string;
};

export type UploadedProductImage = {
  key: string;
  url: string;
};

function getStorageConfig(): StorageConfig {
  const endpoint = process.env.LIARA_ENDPOINT;
  const bucket = process.env.LIARA_BUCKET_NAME;
  const accessKey = process.env.LIARA_ACCESS_KEY;
  const secretKey = process.env.LIARA_SECRET_KEY;

  if (!endpoint || !bucket || !accessKey || !secretKey) {
    throw new Error(
      "Liara storage is not configured. Set LIARA_ENDPOINT, LIARA_BUCKET_NAME, LIARA_ACCESS_KEY, and LIARA_SECRET_KEY.",
    );
  }

  return { endpoint, bucket };
}

function getPublicBaseUrl(endpoint: string): string {
  return endpoint.endsWith("/") ? endpoint : `${endpoint}/`;
}

function getSafeExtension(fileName: string): string {
  const match = fileName.trim().match(/(\.[a-zA-Z0-9]{1,10})$/);
  return match?.[1].toLowerCase() ?? "";
}

function createProductImageKey(fileName: string): string {
  const extension = getSafeExtension(fileName);
  return `products/${Date.now()}-${randomUUID()}${extension}`;
}

export function getProductImageUrl(key: string): string {
  const { endpoint, bucket } = getStorageConfig();
  const normalizedKey = key.replace(/^\/+/, "");
  return new URL(`${bucket}/${normalizedKey}`, getPublicBaseUrl(endpoint)).toString();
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
): Promise<UploadedProductImage> {
  const { bucket } = getStorageConfig();

  if (!file) {
    throw new Error("A product image file is required.");
  }

  if (file.size === 0) {
    throw new Error("Product image file is empty.");
  }

  const key = createProductImageKey(fileName);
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
  } catch {
    throw new Error("Product image upload failed. Check Liara storage configuration and access.");
  }

  return {
    key,
    url: getProductImageUrl(key),
  };
}
