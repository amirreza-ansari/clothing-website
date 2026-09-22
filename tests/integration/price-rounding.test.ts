import assert from "node:assert/strict";
import test from "node:test";
import mongoose from "mongoose";
import { connectDB } from "../../src/lib/db";
import { ProductModel } from "../../src/models/Product";
import { CategoryModel } from "../../src/models/Category";
import { parseAdminProductInput, resolveProductPrice } from "../../src/lib/product-admin";
import { serializeProduct } from "../../src/lib/catalog/serialize";
import { getProductDetail } from "../../src/lib/catalog/product-detail";
import { FINAL_PRICE_EXPRESSION } from "../../src/lib/catalog/list-products";
import { findBlogProducts, searchBlogProducts } from "../../src/lib/blog/products";
import { resolveCheckoutItem } from "../../src/lib/checkout";
import { refreshDynamicProductPrices } from "../../src/lib/pricing";
import { GET as search } from "../../src/app/api/products/search/route";
import { GET as cartProducts } from "../../src/app/api/cart/products/route";

const uri = process.env.PRICE_ROUNDING_TEST_MONGODB_URI;
test("saved rounding survives discounts across database queries, storefronts, cart and checkout", { skip: !uri }, async (t) => {
  const target = new URL(uri!);
  assert.ok(["localhost", "127.0.0.1"].includes(target.hostname) && target.pathname.endsWith("_test"));
  process.env.MONGODB_URI = uri!;
  await connectDB();
  assert.equal((await mongoose.connection.db!.listCollections().toArray()).length, 0, "Use an empty disposable database");
  try {
    const category = await CategoryModel.create({ name: "آزمایش", slug: "rounding-test" });
    const input = parseAdminProductInput({ name: "محصول گرد شده", slug: "rounded-product", brand: "ASUS",
      categoryId: String(category._id), fixedPrice: 98743533, pricingMode: "fixed", roundingZeros: 0,
      discountPercent: 7, stock: 5, rating: 0, warranty: "اصالت کالا", specs: { attributes: [{ label: "اتصال", value: "USB" }] } });
    const document = await ProductModel.create({ ...input, ...await resolveProductPrice(input) });
    // Reproduce editing an existing discounted product to use two trailing zeros.
    await ProductModel.findByIdAndUpdate(document._id, { $set: await resolveProductPrice({ ...input, roundingZeros: 2 }) }, { runValidators: true });
    const updated = (await ProductModel.findById(document._id))!;
    assert.equal(updated.price, 98743500);
    assert.equal(updated.pricing.roundingZeros, 2);
    assert.equal(updated.finalPrice, 91831500);
    assert.equal(serializeProduct(updated.toObject()).finalPrice, 91831500);
    assert.equal((await getProductDetail(document.slug))!.finalPrice, 91831500);
    const searchResult = await search(new Request("http://localhost/api/products/search?q=ASUS"));
    assert.equal((await searchResult.json())[0].finalPrice, 91831500);
    assert.equal((await findBlogProducts([String(document._id)]))[0].finalPrice, 91831500);
    assert.equal((await searchBlogProducts("ASUS"))[0].finalPrice, 91831500);
    const cart = await cartProducts(new Request(`http://localhost/api/cart/products?ids=${document._id}`));
    assert.equal(cart.headers.get("Cache-Control"), "no-store");
    assert.equal((await cart.json())[0].finalPrice, 91831500);
    assert.equal((await resolveCheckoutItem({ productId: String(document._id), quantity: 2 })).price, 91831500);
    assert.equal((await cartProducts(new Request("http://localhost/api/cart/products?ids=invalid"))).status, 400);

    // Verify MongoDB filtering and sorting use the same rounded amount as the UI.
    const halfway = await ProductModel.create({ ...input, slug: "halfway", price: 500, discountPercent: 50, pricing: { roundingZeros: 2 } });
    const legacy = await ProductModel.create({ ...input, slug: "legacy", price: 101, discountPercent: 50 });
    await ProductModel.collection.updateOne({ _id: legacy._id }, { $unset: { pricing: "" } });
    const rows = await ProductModel.aggregate([{ $addFields: { finalPrice: FINAL_PRICE_EXPRESSION } }, { $sort: { finalPrice: 1 } }]);
    assert.deepEqual(rows.map((row) => row.finalPrice), [51, 300, 91831500]);
    for (const row of rows) assert.equal(row.finalPrice, serializeProduct(row).finalPrice);
    const filtered = await ProductModel.aggregate([{ $addFields: { finalPrice: FINAL_PRICE_EXPRESSION } }, { $match: { finalPrice: { $gte: 91831500, $lte: 91831500 } } }]);
    assert.deepEqual(filtered.map((row) => String(row._id)), [String(document._id)]);
    assert.equal((await ProductModel.findById(halfway._id))!.finalPrice, 300);

    // Refresh an FX product and verify discounts still preserve the preference.
    const oldCode = process.env.NERKH_API_CODE;
    process.env.NERKH_API_CODE = "test-only";
    t.after(() => { if (oldCode === undefined) delete process.env.NERKH_API_CODE; else process.env.NERKH_API_CODE = oldCode; });
    t.mock.method(globalThis, "fetch", async () => Response.json({ prices: { USD: 987435.33 } }));
    await ProductModel.updateOne({ _id: document._id }, { $set: { "pricing.mode": "dynamic", "pricing.currency": "USD", "pricing.foreignPrice": 1000 } });
    await refreshDynamicProductPrices({ forceRefresh: true });
    assert.equal((await getProductDetail(document.slug))!.finalPrice, 91831500);
    assert.equal((await resolveCheckoutItem({ productId: String(document._id), quantity: 1 })).price, 91831500);
  } finally {
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  }
});
