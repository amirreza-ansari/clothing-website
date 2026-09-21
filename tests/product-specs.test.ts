import assert from "node:assert/strict";
import test from "node:test";
import { Types } from "mongoose";
import { ProductModel } from "../src/models/Product";
import { getProductSpecItems, getProductSpecBadges } from "../src/lib/product-specs";
import { serializeProduct } from "../src/lib/catalog/serialize";
import { isProduct } from "../src/lib/catalog/contracts";
import { parseAdminProductInput, serializeAdminProduct } from "../src/lib/product-admin";
import { toCartProductInputFromProduct } from "../src/lib/cart";

const mouse = {
  name: "ماوس لاجیتک", slug: "mouse", brand: "Logitech", price: 1000,
  categoryId: new Types.ObjectId(), warranty: "گارانتی شرکتی",
  specs: { cpu: "", gpu: "", ram: 0, storage: "", screenSize: 0,
    attributes: [{ label: "نوع اتصال", value: "بی‌سیم" }, { label: "دقت حسگر", value: "۱۰۰۰ DPI" }] },
};

test("accessory specs survive schema and catalog serialization without fictional laptop specs", async () => {
  const document = new ProductModel(mouse);
  await document.validate();
  const product = serializeProduct(document.toObject());
  assert.deepEqual(serializeAdminProduct(Object.assign(document, { createdAt: new Date(), updatedAt: new Date() })).specs.attributes, mouse.specs.attributes);
  assert.ok(isProduct(product));
  assert.deepEqual(product.specs.attributes, mouse.specs.attributes);
  assert.deepEqual(getProductSpecItems(product.specs), mouse.specs.attributes);
  assert.deepEqual(getProductSpecBadges(product.specs), ["نوع اتصال: بی‌سیم", "دقت حسگر: ۱۰۰۰ DPI"]);
  const cart = toCartProductInputFromProduct(product);
  assert.equal(cart.specs.ram, "");
  assert.equal(cart.specs.screenSize, "");
  assert.equal(isProduct({ ...product, specs: { ...product.specs, attributes: [{ label: 1 }] } }), false);
});

test("laptops still require CPU, GPU and storage when custom specs are absent", async () => {
  await assert.rejects(new ProductModel({ ...mouse, specs: { ...mouse.specs, attributes: [] } }).validate());
  const laptop = { cpu: "Intel Core i5", gpu: "Intel Graphics", ram: 16, storage: "۵۱۲ گیگابایت SSD", screenSize: 15.6 };
  assert.equal(getProductSpecItems(laptop).length, 5);
  assert.equal(getProductSpecItems(laptop)[0].value, laptop.cpu);
});

test("admin updates retain peripheral attributes and reject malformed features", () => {
  const input = { ...mouse, categoryId: String(mouse.categoryId), pricingMode: "fixed", fixedPrice: 1000,
    discountPercent: 0, stock: 5, rating: 0 };
  assert.deepEqual(parseAdminProductInput(input).specs, mouse.specs);
  for (const attributes of [[{ label: "اتصال", value: "" }], "invalid", Array(101).fill({ label: "اتصال", value: "USB" })]) {
    assert.throws(() => parseAdminProductInput({ ...input, specs: { ...mouse.specs, attributes } }));
  }
});


test("custom features supplement existing laptop specifications", () => {
  const items = getProductSpecItems({ cpu: "Core i7", gpu: "RTX 4060", ram: 16, storage: "SSD", screenSize: 15.6,
    attributes: [{ label: "وزن", value: "۲ کیلوگرم" }] });
  assert.equal(items.length, 6);
  assert.equal(items[0].value, "Core i7");
  assert.equal(items[5].label, "وزن");
});
