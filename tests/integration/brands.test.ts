import assert from "node:assert/strict";
import test from "node:test";
import mongoose from "mongoose";
import { connectDB } from "../../src/lib/db";
import { BrandModel } from "../../src/models/Brand";
import { CategoryModel } from "../../src/models/Category";
import { ProductModel } from "../../src/models/Product";
import { SiteContentModel } from "../../src/models/SiteContent";
import { defaultSiteContent } from "../../src/lib/site-defaults";
import { getBrands, migrateLegacyBrands, validateProductBrand } from "../../src/lib/brands";
const uri = process.env.BRANDS_TEST_MONGODB_URI;
test("brand migration is concurrent-safe, preserves edits, and enforces product category membership", { skip: !uri }, async () => {
  const target = new URL(uri!);
  assert.ok(["localhost", "127.0.0.1"].includes(target.hostname) && target.pathname.endsWith("_test"));
  process.env.MONGODB_URI = uri;
  await connectDB();
  assert.equal((await mongoose.connection.db!.listCollections().toArray()).length, 0);
  try {
    const parent = await CategoryModel.create({ name: "لوازم", slug: "accessories" });
    const mouse = await CategoryModel.create({ name: "ماوس", slug: "mouse", parentId: parent._id });
    const laptop = await CategoryModel.create({ name: "لپ‌تاپ", slug: "laptops" });
    await ProductModel.create({ name: "ماوس موجود", slug: "old-mouse", brand: "LegacyCustom", price: 20000, categoryId: mouse._id, warranty: "اصالت", specs: { attributes: [{ label: "اتصال", value: "USB" }] } });
    await SiteContentModel.create({ _id: "storefront", key: "storefront", content: { ...defaultSiteContent, brands: [...defaultSiteContent.brands, { name: "برند قبلی", image: "/old.png", href: "/products?brands=LegacyCustom" }] } });
    await Promise.all([migrateLegacyBrands(), migrateLegacyBrands(), migrateLegacyBrands()]);
    assert.equal(await BrandModel.countDocuments({ key: "legacycustom" }), 1);
    const brand = await BrandModel.findOne({ key: "legacycustom" }).lean();
    assert.equal(brand?.image, "/old.png");
    assert.deepEqual(brand?.categoryIds.map(String), [String(mouse._id)]);
    await BrandModel.updateOne({ key: "legacycustom" }, { $set: { label: "نام تازه", image: "/new.png", categoryIds: [parent._id], showOnHome: false } });
    await migrateLegacyBrands();
    assert.equal((await getBrands()).find((b) => b.name === "LegacyCustom")?.label, "نام تازه");
    assert.equal(await validateProductBrand("legacycustom", String(mouse._id)), "LegacyCustom");
    await assert.rejects(validateProductBrand("LegacyCustom", String(laptop._id)), /دسته‌بندی/);
    await assert.rejects(validateProductBrand("Unknown", String(mouse._id)), /ایجاد/);
    await BrandModel.updateOne({ key: "legacycustom" }, { $set: { active: false } });
    await migrateLegacyBrands();
    await assert.rejects(validateProductBrand("LegacyCustom", String(mouse._id)), /فعال نیست/);
    assert.equal(await validateProductBrand("LegacyCustom", String(mouse._id), { brand: "LegacyCustom", categoryId: mouse._id }), "LegacyCustom");
    assert.equal((await ProductModel.findOne({ slug: "old-mouse" }))?.brand, "LegacyCustom");
    await assert.rejects(BrandModel.create({ name: "Duplicate", key: "legacycustom", label: "تکراری" }), /duplicate key/);
  } finally {
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  }
});
