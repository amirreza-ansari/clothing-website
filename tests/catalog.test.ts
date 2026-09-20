import assert from "node:assert/strict";
import test from "node:test";
import mongoose, { Types } from "mongoose";
import { ProductModel } from "../src/models/Product";
import { serializeProduct } from "../src/lib/catalog/serialize";
import { isProductList, isProductsResponse } from "../src/lib/catalog/contracts";
import { useCartStore } from "../src/store/useCartStore";
import type { CartProductInput } from "../src/types/cart";

const id = new Types.ObjectId();
const source = { _id: id, name: "لپ‌تاپ", slug: "laptop", brand: "ASUS", price: 1000, discountPercent: 10, stock: 2, specs: {}, categoryId: new Types.ObjectId(), createdAt: new Date("2026-01-01") };

test("catalog serialization computes lean prices and shares the client contract", () => {
  const product = serializeProduct(source, new Set([String(id)]));
  assert.equal(product.finalPrice, 900);
  assert.equal(product.isFavorite, true);
  assert.equal(product.createdAt, "2026-01-01T00:00:00.000Z");
  assert.ok(isProductList([product]));
  assert.ok(isProductsResponse({ products: [product], currentPage: 1, totalCount: 1, totalPages: 1 }));
  assert.equal(isProductList([{ ...product, specs: null }]), false);
  assert.equal(isProductList([{ ...product, finalPrice: NaN }]), false);
  assert.equal(isProductsResponse({ products: [], currentPage: -1, totalCount: 0, totalPages: 0 }), false);
});

test("cart blocks unavailable products and bounds invalid quantities", () => {
  const product: CartProductInput = { productId: "test", slug: "test", name: "محصول", englishName: "", brand: "ASUS", image: "", stock: 0, originalPrice: 1000, finalPrice: 900, discountPercent: 10, warranty: "", specs: { cpu: "", ram: "", storage: "", gpu: "", screenSize: "" } };
  useCartStore.getState().clearCart();
  useCartStore.getState().addItem(product);
  assert.equal(useCartStore.getState().items.length, 0);
  useCartStore.getState().addItem({ ...product, stock: 2 }, NaN);
  assert.equal(useCartStore.getState().items[0].quantity, 1);
  useCartStore.getState().addItem({ ...product, stock: 2 }, 99);
  assert.equal(useCartStore.getState().items[0].quantity, 2);
  useCartStore.getState().clearCart();
});

test("saved carts replace stale discounted prices without losing quantity or gift wrap", () => {
  const product: CartProductInput = { productId: "rounded", slug: "rounded", name: "محصول", englishName: "",
    brand: "ASUS", image: "", stock: 5, originalPrice: 98743500, finalPrice: 91831455,
    discountPercent: 7, warranty: "", specs: { cpu: "", ram: "", storage: "", gpu: "", screenSize: "" } };
  useCartStore.getState().clearCart();
  useCartStore.getState().addItem(product, 2, { giftWrap: true });
  useCartStore.getState().syncPrices([{ productId: "rounded", originalPrice: 98743500, finalPrice: 91831500, discountPercent: 7 }]);
  assert.equal(useCartStore.getState().items[0].finalPrice, 91831500);
  assert.equal(useCartStore.getState().items[0].quantity, 2);
  assert.equal(useCartStore.getState().items[0].giftWrap, true);
  assert.equal(useCartStore.getState().finalPrice(), 183663000);
  useCartStore.getState().removeItem("rounded");
  useCartStore.getState().syncPrices([{ productId: "rounded", originalPrice: 98743500, finalPrice: 91831500, discountPercent: 7 }]);
  assert.equal(useCartStore.getState().items.length, 0, "A late response must not restore removed items");
});

test("a database outage never returns a purchasable demo product", async () => {
  const { getProductDetail } = await import("../src/lib/catalog/product-detail");
  const original = process.env.MONGODB_URI;
  delete process.env.MONGODB_URI;
  try { await assert.rejects(getProductDetail("nonexistent-product"), /MONGODB_URI/); }
  finally { if (original !== undefined) process.env.MONGODB_URI = original; }
});

test("a missing product stays missing instead of becoming a demo product", async (context) => {
  const { getProductDetail } = await import("../src/lib/catalog/product-detail");
  const original = process.env.MONGODB_URI;
  process.env.MONGODB_URI = "mongodb://unused-test-host/catalog";
  context.mock.method(mongoose, "connect", async () => mongoose);
  context.mock.method(ProductModel, "exists", async () => null);
  context.mock.method(ProductModel, "findOne", () => ({ lean: async () => null }));
  try { assert.equal(await getProductDetail("missing-product"), null); }
  finally {
    if (original === undefined) delete process.env.MONGODB_URI;
    else process.env.MONGODB_URI = original;
  }
});
