import "server-only";
import { config } from "dotenv";
import { resolve } from "path";

// Load environment variables
config({ path: resolve(process.cwd(), ".env.local") });

import { connectDB } from "@/lib/db";
import { CategoryModel } from "@/models/Category";
import { ProductModel } from "@/models/Product";

async function seedLandingData() {
  await connectDB();

  console.log("🌱 Seeding landing page data...");

  // Clear existing data
  await CategoryModel.deleteMany({});
  await ProductModel.deleteMany({});

  // === Categories (3-level hierarchy) ===
  const laptopCategory = await CategoryModel.create({
    name: "لپ‌تاپ",
    slug: "laptop",
    icon: "Laptop",
    order: 1,
  });

  const gamingLaptop = await CategoryModel.create({
    name: "لپ‌تاپ گیمینگ",
    slug: "laptop-gaming",
    parentId: laptopCategory._id,
    icon: "Gamepad2",
    order: 1,
  });

  const officeLaptop = await CategoryModel.create({
    name: "لپ‌تاپ اداری و دانشجویی",
    slug: "laptop-office",
    parentId: laptopCategory._id,
    icon: "Briefcase",
    order: 2,
  });

  const ultrabook = await CategoryModel.create({
    name: "الترابوک",
    slug: "ultrabook",
    parentId: laptopCategory._id,
    icon: "Sparkles",
    order: 3,
  });

  await CategoryModel.create({
    name: "ایسوس ROG",
    slug: "gaming-asus-rog",
    parentId: gamingLaptop._id,
    order: 1,
  });

  await CategoryModel.create({
    name: "MSI",
    slug: "gaming-msi",
    parentId: gamingLaptop._id,
    order: 2,
  });

  await CategoryModel.create({
    name: "لنوو Legion",
    slug: "gaming-lenovo-legion",
    parentId: gamingLaptop._id,
    order: 3,
  });

  await CategoryModel.create({
    name: "ایسوس",
    slug: "office-asus",
    parentId: officeLaptop._id,
    order: 1,
  });

  await CategoryModel.create({
    name: "اچ‌پی",
    slug: "office-hp",
    parentId: officeLaptop._id,
    order: 2,
  });

  await CategoryModel.create({
    name: "اپل",
    slug: "ultrabook-apple",
    parentId: ultrabook._id,
    order: 1,
  });

  // Accessories category
  const accessories = await CategoryModel.create({
    name: "لوازم جانبی",
    slug: "accessories",
    icon: "Cable",
    order: 2,
  });

  await CategoryModel.create({
    name: "موس و کیبورد",
    slug: "mouse-keyboard",
    parentId: accessories._id,
    icon: "Mouse",
    order: 1,
  });

  await CategoryModel.create({
    name: "هدفون",
    slug: "headphone",
    parentId: accessories._id,
    icon: "Headphones",
    order: 2,
  });

  // Monitor category
  const monitor = await CategoryModel.create({
    name: "مانیتور",
    slug: "monitor",
    icon: "Monitor",
    order: 3,
  });

  await CategoryModel.create({
    name: "مانیتور گیمینگ",
    slug: "monitor-gaming",
    parentId: monitor._id,
    order: 1,
  });

  console.log("✅ Categories created");

  // === Products ===
  const products = [
    // Gaming Laptops
    {
      name: "لپ‌تاپ ایسوس ROG Strix G16",
      slug: "asus-rog-strix-g16",
      brand: "ASUS",
      price: 79_500_000,
      discountPercent: 15,
      stock: 8,
      images: ["/images/products/asus-rog-strix-g16.jpg"],
      categoryId: gamingLaptop._id,
      specs: {
        cpu: "Intel Core i9-13980HX",
        gpu: "NVIDIA RTX 4070",
        ram: 32,
        storage: "1TB SSD NVMe",
        screenSize: 16,
      },
      warranty: "18 ماه گارانتی سازگار ارقام",
      badges: ["پرفروش"],
      rating: 4.8,
    },
    {
      name: "لپ‌تاپ MSI Katana GF66",
      slug: "msi-katana-gf66",
      brand: "MSI",
      price: 61_900_000,
      discountPercent: 10,
      stock: 5,
      images: ["/images/products/msi-katana-gf66.jpg"],
      categoryId: gamingLaptop._id,
      specs: {
        cpu: "Intel Core i7-12650H",
        gpu: "NVIDIA RTX 4050",
        ram: 16,
        storage: "512GB SSD NVMe",
        screenSize: 15.6,
      },
      warranty: "18 ماه گارانتی پارسیان کالا",
      badges: ["جدید"],
      rating: 4.5,
    },
    {
      name: "لپ‌تاپ اپل MacBook Pro 16",
      slug: "apple-macbook-pro-16-m3",
      brand: "Apple",
      price: 148_000_000,
      discountPercent: 5,
      stock: 3,
      images: ["/images/products/macbook-pro-16.jpg"],
      categoryId: ultrabook._id,
      specs: {
        cpu: "Apple M3 Max",
        gpu: "Integrated 40-core GPU",
        ram: 36,
        storage: "1TB SSD",
        screenSize: 16.2,
      },
      warranty: "12 ماه گارانتی اپل ایران",
      badges: ["پیشنهاد ویژه"],
      rating: 4.9,
    },
    {
      name: "لپ‌تاپ لنوو IdeaPad Slim 3",
      slug: "lenovo-ideapad-slim-3",
      brand: "Lenovo",
      price: 27_900_000,
      discountPercent: 8,
      stock: 15,
      images: ["/images/products/lenovo-ideapad-slim-3.jpg"],
      categoryId: officeLaptop._id,
      specs: {
        cpu: "Intel Core i5-12450H",
        gpu: "Intel UHD Graphics",
        ram: 8,
        storage: "512GB SSD",
        screenSize: 15.6,
      },
      warranty: "24 ماه گارانتی لنوو ایران",
      badges: ["جدید"],
      rating: 4.3,
    },
    {
      name: "لپ‌تاپ HP Pavilion 15",
      slug: "hp-pavilion-15-eg2",
      brand: "HP",
      price: 32_500_000,
      discountPercent: 12,
      stock: 12,
      images: ["/images/products/hp-pavilion-15.jpg"],
      categoryId: officeLaptop._id,
      specs: {
        cpu: "Intel Core i7-1255U",
        gpu: "Intel Iris Xe",
        ram: 16,
        storage: "512GB SSD NVMe",
        screenSize: 15.6,
      },
      warranty: "24 ماه گارانتی اچ‌پی ایران",
      badges: ["پرفروش"],
      rating: 4.6,
    },
    {
      name: "لپ‌تاپ ایسوس VivoBook 15",
      slug: "asus-vivobook-15-x1504",
      brand: "ASUS",
      price: 26_900_000,
      discountPercent: 15,
      stock: 18,
      images: ["/images/products/asus-vivobook-15.jpg"],
      categoryId: officeLaptop._id,
      specs: {
        cpu: "Intel Core i5-1235U",
        gpu: "Intel UHD Graphics",
        ram: 8,
        storage: "512GB SSD",
        screenSize: 15.6,
      },
      warranty: "24 ماه گارانتی ایسوس ایران",
      badges: ["فروش ویژه"],
      rating: 4.4,
    },
    {
      name: "لپ‌تاپ Dell Inspiron 15",
      slug: "dell-inspiron-15-3520",
      brand: "Dell",
      price: 29_600_000,
      discountPercent: 10,
      stock: 10,
      images: ["/images/products/dell-inspiron-15.jpg"],
      categoryId: officeLaptop._id,
      specs: {
        cpu: "Intel Core i5-1235U",
        gpu: "Intel UHD Graphics",
        ram: 8,
        storage: "256GB SSD + 1TB HDD",
        screenSize: 15.6,
      },
      warranty: "24 ماه گارانتی دل ایران",
      badges: ["جدید"],
      rating: 4.2,
    },
    {
      name: "لپ‌تاپ ایسر Aspire 5",
      slug: "acer-aspire-5-a515",
      brand: "Acer",
      price: 24_900_000,
      discountPercent: 8,
      stock: 20,
      images: ["/images/products/acer-aspire-5.jpg"],
      categoryId: officeLaptop._id,
      specs: {
        cpu: "AMD Ryzen 5 5500U",
        gpu: "AMD Radeon Graphics",
        ram: 8,
        storage: "512GB SSD",
        screenSize: 15.6,
      },
      warranty: "24 ماه گارانتی ایسر ایران",
      badges: ["پیشنهاد ویژه"],
      rating: 4.1,
    },
    {
      name: "لپ‌تاپ MSI GF63 Thin",
      slug: "msi-gf63-thin-11sc",
      brand: "MSI",
      price: 45_500_000,
      discountPercent: 12,
      stock: 7,
      images: ["/images/products/msi-gf63-thin.jpg"],
      categoryId: gamingLaptop._id,
      specs: {
        cpu: "Intel Core i5-11400H",
        gpu: "NVIDIA GTX 1650",
        ram: 8,
        storage: "512GB SSD",
        screenSize: 15.6,
      },
      warranty: "18 ماه گارانتی ام‌اس‌آی ایران",
      badges: ["فروش ویژه"],
      rating: 4.3,
    },
    {
      name: "لپ‌تاپ ایسوس TUF Gaming F15",
      slug: "asus-tuf-gaming-f15-fx507",
      brand: "ASUS",
      price: 69_900_000,
      discountPercent: 10,
      stock: 6,
      images: ["/images/products/asus-tuf-gaming-f15.jpg"],
      categoryId: gamingLaptop._id,
      specs: {
        cpu: "Intel Core i7-12700H",
        gpu: "NVIDIA RTX 3060",
        ram: 16,
        storage: "1TB SSD NVMe",
        screenSize: 15.6,
      },
      warranty: "18 ماه گارانتی ایسوس ایران",
      badges: ["پرفروش"],
      rating: 4.7,
    },
    {
      name: "لپ‌تاپ لنوو Legion 5",
      slug: "lenovo-legion-5-15ach6h",
      brand: "Lenovo",
      price: 71_500_000,
      discountPercent: 8,
      stock: 5,
      images: ["/images/products/lenovo-legion-5.jpg"],
      categoryId: gamingLaptop._id,
      specs: {
        cpu: "AMD Ryzen 7 5800H",
        gpu: "NVIDIA RTX 3070",
        ram: 16,
        storage: "512GB SSD NVMe",
        screenSize: 15.6,
      },
      warranty: "18 ماه گارانتی لنوو ایران",
      badges: ["جدید"],
      rating: 4.6,
    },
    {
      name: "لپ‌تاپ اپل MacBook Air M2",
      slug: "apple-macbook-air-m2",
      brand: "Apple",
      price: 68_500_000,
      discountPercent: 0,
      stock: 4,
      images: ["/images/products/macbook-air-m2.jpg"],
      categoryId: ultrabook._id,
      specs: {
        cpu: "Apple M2",
        gpu: "Integrated 10-core GPU",
        ram: 8,
        storage: "512GB SSD",
        screenSize: 13.6,
      },
      warranty: "12 ماه گارانتی اپل ایران",
      badges: ["جدید"],
      rating: 4.9,
    },
  ];

  await ProductModel.insertMany(products);

  console.log(`✅ ${products.length} products created`);
  console.log("🎉 Landing data seeded successfully!");
}

seedLandingData()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error("❌ Seed error:", err);
    process.exit(1);
  });
