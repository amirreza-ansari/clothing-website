import assert from "node:assert/strict";
import test from "node:test";
import { Types } from "mongoose";
import { legacyBrands, brandMatchesCategory, brandKey } from "../src/lib/brand-utils";
import { imagePixel, pixelHex } from "../src/lib/color-sampling";
import { ProductModel } from "../src/models/Product";
import { parseAdminProductInput } from "../src/lib/product-admin";

test("legacy brands merge Persian labels, filter keys, logos and actual category assignments", () => {
  const brands = legacyBrands([
    { name: "ایسوس", image: "/old-asus.png", href: "/products?brands=asus" },
    { name: "برند سفارشی", image: "/custom.png", href: "/products?brands=Custom" },
  ], [{ brand: "ASUS", categoryId: "laptops" }, { brand: "ASUS", categoryId: "laptops" }, { brand: "Custom", categoryId: "mice" }]);
  assert.equal(brands.filter((b) => brandKey(b.name) === "asus").length, 1);
  assert.deepEqual(brands.find((b) => b.name === "ASUS")?.categoryIds, ["laptops"]);
  assert.equal(brands.find((b) => b.name === "ASUS")?.image, "/old-asus.png");
  assert.equal(brands.find((b) => b.name === "Custom")?.label, "برند سفارشی");
  assert.equal(brands.find((b) => b.name === "Custom")?.showOnHome, true);
  assert.equal(brands.find((b) => b.name === "Logitech")?.label, "لاجیتک");
});
test("brand category matching includes descendants, excludes siblings and tolerates cycles", () => {
  const categories = [{ id: "accessories", name: "لوازم", parentId: null }, { id: "mice", name: "ماوس", parentId: "accessories" }, { id: "laptops", name: "لپ‌تاپ", parentId: null }];
  assert.equal(brandMatchesCategory({ categoryIds: ["accessories"] }, "mice", categories), true);
  assert.equal(brandMatchesCategory({ categoryIds: ["mice"] }, "laptops", categories), false);
  assert.equal(brandMatchesCategory({ categoryIds: [] }, "laptops", categories), true);
  assert.equal(brandMatchesCategory({ categoryIds: ["other"] }, "mice", [...categories, { id: "accessories", name: "", parentId: "mice" }]), false);
});
test("custom brands and feature-only products are valid without laptop fields", async () => {
  const input = parseAdminProductInput({ name: "ماوس نمونه", slug: "sample-mouse", brand: "برند جدید", categoryId: String(new Types.ObjectId()), pricingMode: "fixed", fixedPrice: 500000, discountPercent: 0, stock: 2, rating: 0, warranty: "اصالت کالا", specs: { attributes: [{ label: "اتصال", value: "USB: C" }] } });
  assert.equal(input.specs.ram, 0);
  assert.equal(input.specs.cpu, "");
  const product = new ProductModel({ ...input, price: input.fixedPrice });
  await product.validate();
  assert.equal(product.brand, "برند جدید");
  assert.equal(product.specs.attributes![0].value, "USB: C");
});
test("color samples match displayed coordinates and clamp far edges", () => {
  assert.equal(imagePixel(25, 100, 400), 100);
  assert.equal(imagePixel(100, 100, 400), 399);
  assert.equal(imagePixel(-2, 100, 400), 0);
  assert.equal(pixelHex(new Uint8ClampedArray([0, 102, 255, 255])), "#0066FF");
});
