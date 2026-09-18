import { loadEnvConfig } from "@next/env";
import { HeadObjectCommand, PutObjectCommand } from "@aws-sdk/client-s3";
import { createHash } from "node:crypto";
import mongoose from "mongoose";
import sharp from "sharp";
import { connectDB } from "../src/lib/db";
import { ProductModel } from "../src/models/Product";
import { CategoryModel } from "../src/models/Category";
import laptops from "./data/demo-products.json";
import accessories from "./data/demo-accessories.json";

const products = [...laptops, ...accessories];
const EXPECTED_COUNT = 80;

// Frozen presentation fixtures. Never refresh prices or overwrite admin edits.
const IMAGE_FOLDER = "products/demo-catalog-v1";

async function retry<T>(action: () => Promise<T>): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await action();
    } catch (error) {
      if (attempt === 2) throw error;
    }
  }
}

async function readImage(url: string): Promise<Buffer> {
  return retry(async () => {
    const response = await fetch(url, { signal: AbortSignal.timeout(30_000) });
    if (!response.ok || !response.headers.get("content-type")?.startsWith("image/")) {
      throw new Error(`Image request failed (${response.status}): ${new URL(url).pathname}`);
    }
    const buffer = Buffer.from(await response.arrayBuffer());
    if (buffer.length > 10 * 1024 * 1024) throw new Error("Image exceeds 10 MB.");
    const metadata = await sharp(buffer, { limitInputPixels: 40_000_000 }).metadata();
    if (!metadata.width || !metadata.height || metadata.width < 300 || metadata.height < 300) {
      throw new Error(`Image is too small: ${new URL(url).pathname}`);
    }
    return buffer;
  });
}

async function prepareImages(urls: string[]): Promise<Map<string, string>> {
  // Import only after loadEnvConfig: the existing S3 module reads env at import time.
  const { s3 } = await import("../src/lib/s3");
  const { getProductImageUrl } = await import("../src/lib/storage-helper");
  const bucket = process.env.LIARA_BUCKET_NAME;
  if (!bucket) throw new Error("LIARA_BUCKET_NAME is not configured.");

  const result = new Map<string, string>();
  let cursor = 0;
  await Promise.all(Array.from({ length: 4 }, async () => {
    while (cursor < urls.length) {
      const source = urls[cursor++];
      const key = `${IMAGE_FOLDER}/${createHash("sha256").update(source).digest("hex").slice(0, 24)}.webp`;
      const publicUrl = getProductImageUrl(key);
      let exists = false;
      try {
        await s3.send(new HeadObjectCommand({ Bucket: bucket, Key: key }));
        exists = true;
      } catch (error) {
        if ((error as { $metadata?: { httpStatusCode?: number } }).$metadata?.httpStatusCode !== 404) {
          throw new Error("Could not check demo image storage.");
        }
      }
      if (!exists) {
        const image = await readImage(source);
        const optimized = await sharp(image, { limitInputPixels: 40_000_000 })
          .rotate()
          .resize({ width: 1000, height: 1000, fit: "inside", withoutEnlargement: true })
          .webp({ quality: 85 })
          .toBuffer();
        await retry(() => s3.send(new PutObjectCommand({
          Bucket: bucket,
          Key: key,
          Body: optimized,
          ContentType: "image/webp",
          CacheControl: "public, max-age=31536000, immutable",
        })));
      }
      // Check public access, MIME type and image decoding before inserting products.
      await readImage(publicUrl);
      result.set(source, publicUrl);
      if (result.size % 10 === 0 || result.size === urls.length) {
        console.log(`Verified ${result.size}/${urls.length} hosted images.`);
      }
    }
  }));
  return result;
}

async function main() {
  loadEnvConfig(process.cwd(), process.env.NODE_ENV !== "production");
  const dryRun = process.argv.includes("--dry-run");
  if (process.argv.slice(2).some((arg) => arg !== "--dry-run")) {
    throw new Error("Supported option: --dry-run");
  }
  if (products.length !== EXPECTED_COUNT || new Set(products.map((p) => p.slug)).size !== EXPECTED_COUNT) {
    throw new Error(`Expected exactly ${EXPECTED_COUNT} unique demo products.`);
  }

  await connectDB();
  const categorySlugs = [...new Set(products.map((p) => p.categorySlug))];
  const categories = await CategoryModel.find({ slug: { $in: categorySlugs } }).select("slug").lean();
  const categoryIds = new Map(categories.map((category) => [category.slug, category._id]));
  const missing = categorySlugs.filter((slug) => !categoryIds.has(slug));
  if (missing.length) throw new Error(`Required catalog categories are missing: ${missing.join(", ")}`);

  // Validate the entire fixture before uploading or writing anything.
  for (const { categorySlug, source, ...product } of products) {
    if (!product.slug.startsWith("demo-") || source.imageUrls.length < 2) {
      throw new Error(`Invalid demo fixture: ${product.slug}`);
    }
    for (const image of source.imageUrls) {
      const url = new URL(image);
      if (url.protocol !== "https:" || url.hostname !== "dkstatics-public.digikala.com") {
        throw new Error(`Unexpected image source: ${product.slug}`);
      }
    }
    await new ProductModel({ ...product, categoryId: categoryIds.get(categorySlug), images: source.imageUrls }).validate();
  }

  const existing = await ProductModel.find({ slug: { $in: products.map((p) => p.slug) } }).select("slug").lean();
  const existingSlugs = new Set(existing.map((product) => product.slug));
  const pending = products.filter((product) => !existingSlugs.has(product.slug));
  console.log(`Demo catalog: ${pending.length} to insert; ${existing.length} already present.`);
  if (dryRun || pending.length === 0) return;

  // All images must be available before any database writes. Deterministic object
  // keys allow failed imports to resume without creating duplicate uploads.
  const hostedImages = await prepareImages([...new Set(pending.flatMap((p) => p.source.imageUrls))]);
  const now = new Date();
  const result = await ProductModel.bulkWrite(pending.map(({ categorySlug, source, ...product }) => ({
    updateOne: {
      filter: { slug: product.slug },
      update: { $setOnInsert: new ProductModel({
        ...product,
        categoryId: categoryIds.get(categorySlug),
        images: source.imageUrls.map((url) => hostedImages.get(url)!),
        pricing: { mode: "fixed" },
        reservedStock: 0,
        createdAt: now,
        updatedAt: now,
      }).toObject({ virtuals: false }) },
      upsert: true,
      // Preserve existing timestamps too if another import inserts the same slug.
      timestamps: false,
    },
  })));
  const total = await ProductModel.countDocuments();
  const demoCount = await ProductModel.countDocuments({ slug: { $in: products.map((p) => p.slug) } });
  if (demoCount !== EXPECTED_COUNT) throw new Error(`Import incomplete: ${demoCount}/${EXPECTED_COUNT} demo products exist. Rerun to resume.`);
  console.log(`Inserted ${result.upsertedCount} demo products. Catalog total: ${total}.`);
}

main().catch((error: unknown) => {
  // Avoid exposing database or storage credentials from driver errors.
  console.error(error instanceof Error && !error.name.startsWith("Mongo")
    ? error.message : "Demo import failed. Check database and storage connectivity.");
  process.exitCode = 1;
}).finally(() => mongoose.disconnect());
