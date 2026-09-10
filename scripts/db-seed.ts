import { loadEnvConfig } from "@next/env";
import mongoose, { type Types } from "mongoose";
import { connectDB } from "../src/lib/db";
import { CategoryModel, ProductModel } from "../src/models";
import { syncAllIndexes } from "./lib/sync-indexes";

type CategorySeed = {
  name: string;
  slug: string;
  icon?: string;
  children?: CategorySeed[];
};

const categorySeeds: CategorySeed[] = [
  {
    name: "لپ‌تاپ",
    slug: "laptop",
    icon: "laptop",
    children: [
      {
        name: "لپ‌تاپ گیمینگ",
        slug: "gaming-laptop",
        children: [
          { name: "ایسوس ROG", slug: "asus-rog" },
          { name: "لنوو Legion", slug: "lenovo-legion" },
          { name: "ام‌اس‌آی", slug: "msi-gaming" },
        ],
      },
      {
        name: "لپ‌تاپ اداری و دانشجویی",
        slug: "office-laptop",
        children: [
          { name: "لنوو ThinkPad", slug: "lenovo-thinkpad" },
          { name: "اچ‌پی EliteBook", slug: "hp-elitebook" },
        ],
      },
      {
        name: "الترابوک و مک‌بوک",
        slug: "ultrabook",
        children: [
          { name: "اپل مک‌بوک", slug: "apple-macbook" },
          { name: "ایسوس Zenbook", slug: "asus-zenbook" },
        ],
      },
    ],
  },
  {
    name: "لوازم جانبی",
    slug: "accessories",
    icon: "mouse",
    children: [
      {
        name: "ماوس و کیبورد",
        slug: "mouse-keyboard",
        children: [
          { name: "ماوس گیمینگ", slug: "gaming-mouse" },
          { name: "کیبورد مکانیکی", slug: "mechanical-keyboard" },
        ],
      },
      {
        name: "کیف و کوله",
        slug: "bags",
        children: [{ name: "کوله‌پشتی لپ‌تاپ", slug: "laptop-backpack" }],
      },
    ],
  },
  {
    name: "قطعات سخت‌افزاری",
    slug: "hardware",
    icon: "cpu",
    children: [
      {
        name: "حافظه و رم",
        slug: "memory",
        children: [
          { name: "حافظه SSD", slug: "ssd" },
          { name: "رم لپ‌تاپ", slug: "laptop-ram" },
        ],
      },
    ],
  },
];

async function upsertCategory(
  seed: CategorySeed,
  parentId: Types.ObjectId | null,
  order: number,
): Promise<number> {
  const category = await CategoryModel.findOneAndUpdate(
    { slug: seed.slug },
    { name: seed.name, parentId, icon: seed.icon ?? null, order },
    { upsert: true, returnDocument: "after", setDefaultsOnInsert: true },
  );
  let count = 1;
  for (const [childOrder, child] of (seed.children ?? []).entries()) {
    count += await upsertCategory(child, category._id, childOrder);
  }
  return count;
}

async function seedProducts(): Promise<number> {
  const productSeeds = [
    {
      slug: "asus-rog-strix-g16-2026",
      categorySlug: "asus-rog",
      name: "لپ‌تاپ ایسوس ROG Strix G16",
      brand: "ASUS",
      price: 145_000_000,
      discountPercent: 8,
      stock: 5,
      images: ["/images/products/asus-rog-strix-g16-1.jpg"],
      specs: { cpu: "Intel Core i9-14900HX", gpu: "NVIDIA RTX 4070", ram: 32, storage: "۱ ترابایت SSD NVMe", screenSize: 16 },
      warranty: "۱۸ ماه گارانتی سازگار ارقام",
      badges: ["فروش ویژه", "گارانتی اصالت"],
      rating: 4.7,
    },
    {
      slug: "lenovo-legion-5-pro-2026",
      categorySlug: "lenovo-legion",
      name: "لپ‌تاپ لنوو Legion 5 Pro",
      brand: "Lenovo",
      price: 118_000_000,
      discountPercent: 5,
      stock: 8,
      images: ["/images/products/lenovo-legion-5-pro-1.jpg"],
      specs: { cpu: "AMD Ryzen 9 8945HS", gpu: "NVIDIA RTX 4060", ram: 16, storage: "۱ ترابایت SSD NVMe", screenSize: 16 },
      warranty: "۲۴ ماه گارانتی آواژنگ",
      badges: ["پرفروش"],
      rating: 4.5,
    },
    {
      slug: "hp-elitebook-840-g11",
      categorySlug: "hp-elitebook",
      name: "لپ‌تاپ اچ‌پی EliteBook 840 G11",
      brand: "HP",
      price: 96_500_000,
      discountPercent: 0,
      stock: 12,
      images: ["/images/products/hp-elitebook-840-g11-1.jpg"],
      specs: { cpu: "Intel Core Ultra 7 155U", gpu: "Intel Graphics", ram: 16, storage: "۵۱۲ گیگابایت SSD NVMe", screenSize: 14 },
      warranty: "۱۲ ماه گارانتی اصلی",
      badges: ["جدید"],
      rating: 4.3,
    },
    {
      slug: "apple-macbook-air-m4-13",
      categorySlug: "apple-macbook",
      name: "لپ‌تاپ اپل MacBook Air M4",
      brand: "Apple",
      price: 132_000_000,
      discountPercent: 3,
      stock: 4,
      images: ["/images/products/apple-macbook-air-m4-1.jpg"],
      specs: { cpu: "Apple M4", gpu: "Apple M4 GPU", ram: 16, storage: "۵۱۲ گیگابایت SSD", screenSize: 13.6 },
      warranty: "۱۲ ماه گارانتی بین‌المللی",
      badges: ["پیشنهاد ویژه", "ارسال رایگان"],
      rating: 4.8,
    },
  ] as const;

  let count = 0;
  for (const { categorySlug, ...product } of productSeeds) {
    const category = await CategoryModel.findOne({ slug: categorySlug });
    if (!category) throw new Error(`Seed category not found: ${categorySlug}`);
    await ProductModel.findOneAndUpdate(
      { slug: product.slug },
      { ...product, categoryId: category._id },
      { upsert: true, returnDocument: "after", setDefaultsOnInsert: true },
    );
    count += 1;
  }
  return count;
}

async function main() {
  loadEnvConfig(process.cwd(), true);
  try {
    await connectDB();
    await syncAllIndexes();
    let categoryCount = 0;
    for (const [order, seed] of categorySeeds.entries()) {
      categoryCount += await upsertCategory(seed, null, order);
    }
    const productCount = await seedProducts();
    console.log(`Seed completed: ${categoryCount} categories, ${productCount} products.`);
  } catch (error) {
    console.error(error instanceof Error ? error.message : "Seed failed.");
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

void main();
