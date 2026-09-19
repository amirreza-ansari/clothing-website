import "server-only";
import { cache } from "react";
import { connectDB } from "@/lib/db";
import { BrandModel } from "@/models/Brand";
import { CategoryModel } from "@/models/Category";
import { ProductModel } from "@/models/Product";
import { getSiteContent } from "@/lib/site-content";
import { brandKey, brandMatchesCategory, legacyBrands } from "@/lib/brand-utils";
import { ProductInputError } from "@/lib/product-admin";
import type { Brand, BrandCategory } from "@/types/brand";

async function getLegacy() {
  const content = await getSiteContent();
  const products = process.env.MONGODB_URI
    ? await ProductModel.aggregate<{ brand: string; categoryId: string }>([
      { $group: { _id: { brand: "$brand", categoryId: "$categoryId" } } },
      { $project: { _id: 0, brand: "$_id.brand", categoryId: { $toString: "$_id.categoryId" } } },
    ]) : [];
  return legacyBrands(content.brands, products);
}

// Only admin entry points write the migration. Upserts preserve edits and archived brands on every rerun.
export async function migrateLegacyBrands() {
  await connectDB();
  const legacy = await getLegacy();
  await BrandModel.createIndexes();
  const existingKeys = new Set(await BrandModel.distinct("key"));
  for (const entry of legacy) {
    const { name, label, image, categoryIds, showOnHome, active, order } = entry;
    const brand = { name, label, image, categoryIds, showOnHome, active, order };
    if (existingKeys.has(brandKey(name))) continue;
    const key = brandKey(brand.name);
    try {
      await BrandModel.updateOne({ key }, { $setOnInsert: { ...brand, key } }, { upsert: true });
    } catch (error) {
      if (!(error && typeof error === "object" && "code" in error && error.code === 11000)) throw error;
    }
  }
}
export const getBrands = cache(async (): Promise<Brand[]> => {
  if (!process.env.MONGODB_URI) return getLegacy();
  await connectDB();
  const stored = await BrandModel.find().sort({ order: 1, label: 1 }).lean();
  const brands = stored.map((b) => ({ id: String(b._id), name: b.name, label: b.label, image: b.image, categoryIds: b.categoryIds.map(String), showOnHome: b.showOnHome, active: b.active, order: b.order }));
  // Existing sites keep their storefront until an administrator first visits the new section.
  if (!stored.length) return getLegacy();
  return brands;
});
export async function getAdminBrands() {
  await migrateLegacyBrands();
  return getBrands();
}
export const getBrandCategories = cache(async (): Promise<BrandCategory[]> => {
  if (!process.env.MONGODB_URI) return [];
  await connectDB();
  return (await CategoryModel.find().sort({ order: 1 }).lean()).map((c) => ({ id: String(c._id), name: c.name, slug: c.slug, parentId: c.parentId ? String(c.parentId) : null }));
});
export async function validateProductBrand(name: string, categoryId: string, existing?: { brand: string; categoryId: unknown } | null) {
  await migrateLegacyBrands();
  const brand = await BrandModel.findOne({ key: brandKey(name) }).lean();
  if (!brand) throw new ProductInputError("برند را ابتدا در بخش مدیریت برندها ایجاد کنید.");
  if (existing?.brand === brand.name && String(existing.categoryId) === categoryId) return brand.name;
  if (!brand.active || !brandMatchesCategory({ categoryIds: brand.categoryIds.map(String) }, categoryId, await getBrandCategories())) {
    throw new ProductInputError("این برند برای دسته‌بندی انتخاب‌شده فعال نیست.");
  }
  return brand.name;
}
