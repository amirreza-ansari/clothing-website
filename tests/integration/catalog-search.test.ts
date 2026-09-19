import assert from "node:assert/strict";
import test from "node:test";
import mongoose from "mongoose";
import { connectDB } from "../../src/lib/db";
import { GET } from "../../src/app/api/products/search/route";
import { productPosts } from "../../src/lib/blog/data";
import { BlogPostModel } from "../../src/models/Blog";
import { SiteContentModel } from "../../src/models/SiteContent";
import { ProductModel } from "../../src/models/Product";

const uri = process.env.CATALOG_SEARCH_TEST_MONGODB_URI;
test("public suggestions use literal Persian search; related posts respect product and publication boundaries", { skip: !uri }, async () => {
  const target = new URL(uri!);
  assert.ok(["localhost", "127.0.0.1"].includes(target.hostname) && target.pathname.endsWith("_test"));
  process.env.MONGODB_URI = uri!;
  await connectDB();
  assert.equal((await mongoose.connection.db!.listCollections().toArray()).length, 0, "Use an empty disposable database");
  try {
    const id = new mongoose.Types.ObjectId();
    await ProductModel.collection.insertMany(Array.from({ length: 8 }, (_, index) => ({
      _id: index === 0 ? id : new mongoose.Types.ObjectId(), name: `کیبورد مدل ۱۲۳ ${index}`, slug: `keyboard-${index}`,
      brand: "ASUS", price: 1000000, discountPercent: 10, stock: 3, reservedStock: 3, rating: 5 - index / 10,
    })));
    const search = async (q: string) => (await GET(new Request(`http://localhost/api/products/search?q=${encodeURIComponent(q)}`))).json();
    const result = await search("كيبورد 123 asus");
    assert.equal(result.length, 6);
    assert.equal(result[0]._id, String(id));
    assert.equal(result[0].finalPrice, 900000);
    assert.equal(result[0].stock, 0);
    assert.deepEqual(await search(".*"), []);
    assert.deepEqual(await search("  "), []);
    const now = new Date();
    await SiteContentModel.updateOne({ _id: "storefront" }, { $set: { key: "storefront", "content.blogMigratedAt": now.toISOString() } }, { upsert: true });
    const productId = String(id);
    const card = { type: "productCard", attrs: { productId } };
    const doc = { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "بررسی محصول" }] }] };
    const posts = [
      { slug: "generated", sourceProductId: productId, body: doc, status: "published", publishAt: now },
      { slug: "embedded", body: { type: "doc", content: [card] }, status: "published", publishAt: now },
      { slug: "nested", body: { type: "doc", content: [{ type: "blockquote", content: [card] }] }, status: "scheduled", publishAt: new Date(now.getTime() - 1000) },
      { slug: "draft", sourceProductId: productId, body: doc, status: "draft", publishAt: now },
      { slug: "future", sourceProductId: productId, body: doc, status: "scheduled", publishAt: new Date(now.getTime() + 3600000) },
      { slug: "trash", sourceProductId: productId, body: doc, status: "trash", publishAt: now },
      { slug: "unrelated", sourceProductId: String(new mongoose.Types.ObjectId()), body: doc, status: "published", publishAt: now },
    ];
    await BlogPostModel.insertMany(posts.map((post) => ({ ...post, slugs: [post.slug], title: post.slug })));
    assert.deepEqual((await productPosts(productId)).map((post) => post.slug).sort(), ["embedded", "generated", "nested"]);
    assert.deepEqual(await productPosts(String(new mongoose.Types.ObjectId())), []);
    assert.deepEqual(await productPosts("invalid"), []);
  } finally {
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  }
});
