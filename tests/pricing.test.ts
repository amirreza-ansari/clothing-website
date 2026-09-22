import assert from "node:assert/strict";
import test from "node:test";
import mongoose from "mongoose";
import { calculateDynamicPrice, refreshDynamicProductPrices, serializePricing } from "../src/lib/pricing";
import { calculateFinalPrice, roundProductPrice } from "../src/lib/price-rounding";
import { serializeProduct } from "../src/lib/catalog/serialize";
import { parseAdminProductInput, resolveProductPrice, serializeAdminProduct } from "../src/lib/product-admin";
import { ProductModel } from "../src/models/Product";

test("calculates dynamic Toman price with rounding and markup", () => {
  assert.equal(calculateDynamicPrice(1200, 46140, 0), 55368000);
  assert.equal(calculateDynamicPrice(1250, 63000, 0), 78750000);
  assert.equal(calculateDynamicPrice(1200, 46140, 10), 60904800);
  assert.equal(calculateDynamicPrice(0, 46140, 10), 0);
});

test("serializes Mongoose pricing metadata into plain values", () => {
  assert.deepEqual(
    serializePricing({
      mode: "dynamic",
      currency: "AED",
      foreignPrice: "2500",
      markupPercent: "5",
      fxRate: "12345",
      fxUpdatedAt: new Date("2026-09-12T08:00:00.000Z"),
    }),
    {
      mode: "dynamic",
      currency: "AED",
      foreignPrice: 2500,
      markupPercent: 5,
      roundingZeros: 0,
      fxRate: 12345,
      fxUpdatedAt: "2026-09-12T08:00:00.000Z",
    },
  );
});

test("defaults invalid pricing fields safely", () => {
  assert.deepEqual(serializePricing(null), {
    mode: "fixed",
    currency: null,
    foreignPrice: 0,
    markupPercent: 0,
    roundingZeros: 0,
    fxRate: null,
    fxUpdatedAt: null,
  });
});

test("rounds the example to every supported precision and handles halfway values", () => {
  const expected = [98743533, 98743530, 98743500, 98744000, 98740000, 98700000];
  expected.forEach((price, zeros) => assert.equal(roundProductPrice(98743533, zeros), price));
  assert.equal(roundProductPrice(98743550, 2), 98743600);
  assert.equal(roundProductPrice(98743500, 2), 98743500);
  assert.equal(roundProductPrice(0, 5), 0);
  assert.equal(roundProductPrice(49999, 5), 0);
  assert.equal(roundProductPrice(50000, 5), 100000);
});

test("dynamic rounding follows markup without double-rounding", () => {
  assert.equal(calculateDynamicPrice(98743533, 1, 0, 2), 98743500);
  assert.equal(calculateDynamicPrice(1200, 46140, 10, 5), 60900000);
  assert.equal(calculateDynamicPrice(149.9, 1, 0, 2), 100);
  assert.equal(calculateDynamicPrice(149.9, 1, 0), 150);
});

test("discounted prices keep the selected trailing zeros, including halfway and full discounts", () => {
  const expected = [91831486, 91831480, 91831500, 91832000, 91830000, 91800000];
  expected.forEach((price, zeros) => {
    const basePrice = roundProductPrice(98743533, zeros);
    const document = new ProductModel({ price: basePrice, discountPercent: 7, pricing: { roundingZeros: zeros } });
    assert.equal(calculateFinalPrice(basePrice, 7, zeros), price);
    assert.equal(document.finalPrice, price);
    assert.equal(serializeProduct(document.toObject()).finalPrice, price);
    assert.equal(calculateFinalPrice(basePrice, 100, zeros), 0);
  });
  assert.equal(calculateFinalPrice(500, 50, 2), 300);
  assert.equal(calculateFinalPrice(199.9, 25, 2), 100);
  assert.equal(calculateFinalPrice(101, 50), 51);
});

const input = {
  name: "محصول آزمایشی", slug: "rounding-test", brand: "ASUS",
  categoryId: "507f1f77bcf86cd799439011", pricingMode: "fixed", fixedPrice: 98743533,
  discountPercent: 0, stock: 1, rating: 0, warranty: "اصالت کالا",
  specs: { attributes: [{ label: "اتصال", value: "USB" }] },
};

test("admin price resolution persists rounding and serializes it for editing", async () => {
  for (let roundingZeros = 0; roundingZeros <= 5; roundingZeros++) {
    const parsed = parseAdminProductInput({ ...input, roundingZeros });
    const resolved = await resolveProductPrice(parsed);
    assert.equal(resolved.price, roundProductPrice(input.fixedPrice, roundingZeros));
    const document = new ProductModel({ ...parsed, ...resolved });
    await document.validate();
    const serialized = serializeAdminProduct(Object.assign(document, { createdAt: new Date(), updatedAt: new Date() }));
    assert.equal(serialized.roundingZeros, roundingZeros);
    assert.equal(serialized.pricing.roundingZeros, roundingZeros);
    assert.equal(serialized.price, resolved.price);
  }
  const legacy = await resolveProductPrice(parseAdminProductInput(input));
  assert.equal(legacy.price, input.fixedPrice);
  assert.equal(legacy.pricing.roundingZeros, 0);
});

test("invalid rounding precision is rejected by input and schema validation", async () => {
  for (const roundingZeros of [-1, 6, 2.5, "invalid", Infinity]) {
    assert.throws(() => parseAdminProductInput({ ...input, roundingZeros }));
    await assert.rejects(new ProductModel({ ...input, price: input.fixedPrice, pricing: { roundingZeros } }).validate());
    assert.equal(serializePricing({ roundingZeros }).roundingZeros, 0);
  }
  assert.equal(serializePricing({ roundingZeros: "5" }).roundingZeros, 5);
});

test("dynamic saves and FX refreshes respect each product's rounding preference", async (t) => {
  const oldCode = process.env.NERKH_API_CODE;
  const oldUri = process.env.MONGODB_URI;
  process.env.NERKH_API_CODE = "test-only";
  process.env.MONGODB_URI = "mongodb://unused-test-host/pricing";
  t.after(() => {
    if (oldCode === undefined) delete process.env.NERKH_API_CODE;
    else process.env.NERKH_API_CODE = oldCode;
    if (oldUri === undefined) delete process.env.MONGODB_URI;
    else process.env.MONGODB_URI = oldUri;
  });
  t.mock.method(globalThis, "fetch", async () => Response.json({ prices: { USD: 461400, AED: 123450 } }));
  t.mock.method(mongoose, "connect", async () => mongoose);
  t.mock.method(ProductModel, "exists", async () => ({ _id: input.categoryId }));
  const products = [
    { _id: "rounded", pricing: { mode: "dynamic", currency: "USD", foreignPrice: 1200, markupPercent: 10, roundingZeros: 5 } },
    { _id: "legacy", pricing: { mode: "dynamic", currency: "AED", foreignPrice: 1200, markupPercent: 10 } },
  ];
  t.mock.method(ProductModel, "find", () => ({ select: () => ({ lean: async () => products }) }));
  const bulkWrite = t.mock.method(ProductModel, "bulkWrite", async () => ({}));
  const summary = await refreshDynamicProductPrices({ forceRefresh: true });
  assert.equal(summary.refreshed, 2);
  const operations = bulkWrite.mock.calls[0].arguments[0] as unknown as { updateOne: { update: { $set: { price: number } } } }[];
  assert.deepEqual(operations.map((op) => op.updateOne.update.$set.price), [60900000, 16295400]);
  const saved = await resolveProductPrice(parseAdminProductInput({
    ...input, pricingMode: "dynamic", currency: "USD", foreignPrice: 1200, markupPercent: 10, roundingZeros: 5,
  }));
  assert.equal(saved.price, 60900000);
  assert.equal(saved.pricing.roundingZeros, 5);
});
