import assert from "node:assert/strict";
import test from "node:test";
import mongoose from "mongoose";
import { connectDB } from "../../src/lib/db";
import { getSimilarProducts } from "../../src/lib/catalog/similar-products";
import { ProductModel } from "../../src/models/Product";

const uri = process.env.SIMILAR_PRODUCTS_TEST_MONGODB_URI;

test("similar products respect category, availability, discounted prices, favorites and result limits", { skip: !uri }, async () => {
  const target = new URL(uri!);
  assert.ok(["localhost", "127.0.0.1"].includes(target.hostname) && target.pathname.endsWith("_test"));
  process.env.MONGODB_URI = uri!;
  await connectDB();
  assert.equal((await mongoose.connection.db!.listCollections().toArray()).length, 0, "Use an empty disposable database");

  try {
    const categoryId = new mongoose.Types.ObjectId();
    const otherCategoryId = new mongoose.Types.ObjectId();
    const currentId = new mongoose.Types.ObjectId();
    const favoriteId = new mongoose.Types.ObjectId();
    const base = { categoryId, brand: "ASUS", price: 10000000, discountPercent: 0, stock: 5, reservedStock: 0, rating: 4 };
    await ProductModel.collection.insertMany([
      { ...base, _id: currentId, slug: "current", discountPercent: 20 },
      { ...base, _id: favoriteId, slug: "discounted-match", discountPercent: 20, reservedStock: 2 },
      { ...base, slug: "other-brand-match", brand: "Lenovo", price: 8000000 },
      { ...base, slug: "nearby", price: 8100000 },
      { ...base, slug: "rounded-match", price: 8000049, pricing: { mode: "fixed", roundingZeros: 2 }, rating: 3 },
      { ...base, slug: "unrelated", categoryId: otherCategoryId, price: 8000000 },
      { ...base, slug: "reserved", price: 8000000, reservedStock: 5 },
      { ...base, slug: "sold-out", price: 8000000, stock: 0 },
      ...Array.from({ length: 8 }, (_, index) => ({ ...base, slug: `farther-${index}`, price: 11000000 + index * 100000 })),
    ]);

    const products = await getSimilarProducts(String(currentId), new Set([String(favoriteId)]));
    assert.equal(products.length, 8);
    assert.deepEqual(products.slice(0, 4).map((product) => product.slug), ["discounted-match", "rounded-match", "other-brand-match", "nearby"]);
    assert.equal(products[0].finalPrice, 8000000);
    assert.equal(products[0].stock, 3);
    assert.equal(products[0].isFavorite, true);
    assert.equal(products[1].isFavorite, false);
    assert.ok(products.every((product) => product.categoryId === String(categoryId) && product.stock > 0 && product._id !== String(currentId)));
    assert.deepEqual(await getSimilarProducts("invalid"), []);
    assert.deepEqual(await getSimilarProducts(String(new mongoose.Types.ObjectId())), []);

    await ProductModel.deleteMany({ _id: { $ne: currentId } });
    assert.deepEqual(await getSimilarProducts(String(currentId)), []);
  } finally {
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  }
});
