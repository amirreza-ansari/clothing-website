import assert from "node:assert/strict";
import test from "node:test";
import mongoose from "mongoose";
import { connectDB } from "../../src/lib/db";
import { CategoryModel } from "../../src/models/Category";
import { ProductModel } from "../../src/models/Product";
import { getTorobProducts } from "../../src/lib/torob/products";
import { parseTorobRequest } from "../../src/lib/torob/contract";
import { getProductDetail } from "../../src/lib/catalog/product-detail";
import { refreshDynamicProductPrices } from "../../src/lib/pricing";

const uri = process.env.TOROB_TEST_MONGODB_URI;
test("Torob feed pagination, lookup, deletion and pricing agree with the catalog", { skip: !uri }, async (t) => {
  const target = new URL(uri!);
  assert.ok(["localhost", "127.0.0.1"].includes(target.hostname) && target.pathname.endsWith("_test"));
  process.env.MONGODB_URI = uri!;
  await connectDB();
  assert.equal((await mongoose.connection.db!.listCollections().toArray()).length, 0, "Use an empty disposable database");
  const origin = "https://lapiran.com";
  const feed = (body: unknown) => getTorobProducts(parseTorobRequest(body), origin);
  try {
    const category = await CategoryModel.create({ name: "آزمایش", slug: "torob-test" });
    const createdAt = new Date("2024-01-01T00:00:00Z");
    const updatedAt = new Date("2024-01-02T00:00:00Z");
    await CategoryModel.collection.updateOne({ _id: category._id }, { $set: { createdAt, updatedAt } });
    for (const count of [0, 1, 100, 101, 201]) {
      await ProductModel.deleteMany({});
      if (count) await ProductModel.insertMany(Array.from({ length: count }, (_, i) => ({
        name: `محصول ${i}`, slug: i === 0 ? "سرفیس+۹" : `torob-${i}`, brand: "ASUS", price: 100000,
        discountPercent: 10, stock: 2, reservedStock: i === 0 ? 2 : 0, categoryId: category._id,
        specs: { attributes: [{ label: "اتصال", value: "USB" }] }, images: ["/images/main.png"],
        warranty: "اصالت", createdAt, updatedAt,
      })));
      const expected = (await ProductModel.find().sort({ _id: -1 }).select("_id").lean()).map(row => String(row._id));
      for (const sort of ["date_added_desc", "date_updated_desc"]) {
        const seen: string[] = [];
        for (let page = 1; page <= Math.max(1, Math.ceil(count / 100)); page++) {
          const result = await feed({ page, sort });
          assert.equal(result.total, count);
          assert.equal(result.current_page, page);
          assert.equal(result.max_pages, Math.max(1, Math.ceil(count / 100)));
          assert.equal(result.products.length, Math.max(0, Math.min(100, count - (page - 1) * 100)));
          seen.push(...result.products.map(row => row.page_unique));
        }
        assert.deepEqual(seen, expected);
        assert.deepEqual((await feed({ page: 20, sort })).products, []);
      }
      const seen: string[] = [];
      let cursor: string | null = null;
      let page = 1;
      do {
        const result = await feed({ sort: "product_id_desc", ...(cursor ? { cursor } : {}) });
        assert.equal(result.total, null);
        assert.equal(result.max_pages, null);
        assert.equal(result.current_page, page++);
        seen.push(...result.products.map(row => row.page_unique));
        cursor = result.next_cursor;
        assert.ok(page <= 4);
      } while (cursor);
      assert.deepEqual(seen, expected);
    }
    const document = (await ProductModel.findOne({ slug: "سرفیس+۹" }))!;
    const id = String(document._id);
    const byId = await feed({ page_uniques: [id, id, "unknown", new mongoose.Types.ObjectId().toHexString()] });
    const byUrl = await feed({ page_urls: [`${origin}/product/${encodeURIComponent(document.slug)}/?utm_source=torob`, "https://other.com/product/سرفیس+۹"] });
    assert.deepEqual(byId, byUrl);
    assert.equal(byId.total, 1);
    assert.equal(byId.products[0].availability, false);
    assert.equal(byId.products[0].current_price, (await getProductDetail(document.slug))!.finalPrice);
    assert.equal((await feed({ page_uniques: (await ProductModel.find().select("_id")).map(row => String(row._id)) })).products.length, 201);

    const renamed = await CategoryModel.create({ name: "نام تازه", slug: "renamed" });
    const renameTime = new Date("2030-01-01T00:00:00Z");
    await CategoryModel.collection.updateOne({ _id: renamed._id }, { $set: { updatedAt: renameTime } });
    await ProductModel.updateOne({ _id: document._id }, { $set: { categoryId: renamed._id } });
    const updated = (await feed({ page: 1, sort: "date_updated_desc" })).products[0];
    assert.equal(updated.page_unique, id);
    assert.equal(updated.category_name, "نام تازه");
    assert.equal(updated.date_updated, renameTime.toISOString());

    const oldCode = process.env.NERKH_API_CODE;
    process.env.NERKH_API_CODE = "test-only";
    t.after(() => { if (oldCode === undefined) delete process.env.NERKH_API_CODE; else process.env.NERKH_API_CODE = oldCode; });
    t.mock.method(globalThis, "fetch", async () => Response.json({ prices: { USD: 987435.33 } }));
    await ProductModel.updateOne({ _id: document._id }, { $set: { discountPercent: 7, "pricing.mode": "dynamic", "pricing.currency": "USD", "pricing.foreignPrice": 1000, "pricing.roundingZeros": 2 } });
    await refreshDynamicProductPrices({ forceRefresh: true });
    assert.equal((await feed({ page_uniques: [id] })).products[0].current_price, 91831500);
    assert.equal((await getProductDetail(document.slug))!.finalPrice, 91831500);
    await ProductModel.deleteOne({ _id: document._id });
    const deleted = await feed({ page_uniques: [id] });
    assert.deepEqual(deleted, { api_version: "torob_api_v3", current_page: 1, total: 0, max_pages: 1, next_cursor: null, products: [] });
    assert.deepEqual(await feed({ page_urls: [byId.products[0].page_url] }), deleted);
  } finally {
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  }
});
