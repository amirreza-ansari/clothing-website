import mongoose from "mongoose";
import {
  CategoryModel,
  ProductModel,
  UserModel,
  OrderModel,
  ReviewModel,
} from "../src/models/index";
async function main() {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("Set MONGODB_URI to an empty local test database.");
  const target = new URL(uri);
  if (
    !["localhost", "127.0.0.1"].includes(target.hostname) ||
    !target.pathname.endsWith("_test")
  )
    throw new Error(
      "Only a local database with a name ending in _test is allowed.",
    );
  await mongoose.connect(uri, { autoCreate: false, autoIndex: false });
  if ((await mongoose.connection.db!.listCollections().toArray()).length)
    throw new Error(
      "Refusing to seed a nonempty database. Use a fresh local test database.",
    );
  const categories = await CategoryModel.insertMany(
    Array.from({ length: 10 }, (_, i) => ({
      name: [
        "لپ‌تاپ",
        "گیمینگ",
        "مانیتور",
        "لوازم جانبی",
        "هدفون",
        "تبلت",
        "کابل",
        "حافظه",
        "مک‌بوک",
        "کیبورد",
      ][i],
      slug: `test-category-${i}`,
      image: i < 3 ? "/images/hero/laptop-2026.png" : "",
      order: i,
    })),
  );
  const products = await ProductModel.insertMany(
    Array.from({ length: 24 }, (_, i) => ({
      name:
        [
          "لپ‌تاپ ایسوس ویووبوک ۱۵",
          "لپ‌تاپ لنوو مدل آیدیاپد",
          "لپ‌تاپ گیمینگ ایسوس",
        ][i % 3] + ` مدل ${i.toLocaleString("fa-IR")}`,
      slug: `test-product-${i}`,
      brand: i % 2 ? "Lenovo" : "ASUS",
      price: 25000000 + i * 1000000,
      stock: i % 8,
      discountPercent: i % 3 ? 0 : 10,
      categoryId: categories[i % 10]._id,
      images: ["/images/hero/laptop-2026.png"],
      specs: {
        cpu: "Core i7",
        gpu: "RTX 4060",
        ram: 16,
        storage: "512GB SSD",
        screenSize: 15.6,
      },
      warranty: "۱۸ ماه گارانتی",
      rating: 4,
    })),
  );
  const users = await UserModel.insertMany([
    { name: "مشتری آزمایشی", mobileNumber: "09120000001" },
    { name: "زهرا محمدی", mobileNumber: "09120000002" },
    { name: "علی رضایی", mobileNumber: "09120000003" },
  ]);
  for (let i = 0; i < 12; i++)
    await OrderModel.create({
      userId: users[i % 3]._id,
      items: [
        {
          productId: String(products[i]._id),
          name: products[i].name,
          price: products[i].price,
          qty: 1,
          warranty: products[i].warranty,
        },
      ],
      shippingMethod: "pishtaz",
      shippingCost: 50000,
      totalAmount: products[i].price + 50000,
      deliveryDate: "۱۴۰۵/۰۶/۳۰",
      deliverySlot: "۱۰ تا ۱۲",
      address: {
        postalCode: "1234567890",
        address: "خیابان آزمایش، پلاک ۱",
        city: "لامرد",
        receiverName: users[i % 3].name,
        receiverPhone: users[i % 3].mobileNumber,
      },
      paymentStatus: i % 4 === 0 ? "pending" : "paid",
      createdAt: new Date(Date.now() - i * 2 * 86400000),
      status:
        i % 3 === 0 ? "processing" : i % 3 === 1 ? "shipped" : "delivered",
    });
  await ReviewModel.create({
    productId: products[0]._id,
    userId: users[0]._id,
    rating: 5,
    comment: "بسته‌بندی مناسب و کیفیت عالی بود.",
    isApproved: false,
  });
  await CategoryModel.syncIndexes();
  await ProductModel.syncIndexes();
  await UserModel.syncIndexes();
  await mongoose.disconnect();
  console.log("Isolated admin fixtures ready.");
}
main().catch((e) => {
  console.error(e.message);
  void mongoose.disconnect().finally(() => process.exit(1));
});
