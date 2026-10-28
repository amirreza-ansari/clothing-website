import assert from "node:assert/strict";
import test from "node:test";
import mongoose from "mongoose";
import { localMongo } from "../helpers/local-mongo";
import { connectDB } from "../../src/lib/db";
import { ProductModel } from "../../src/models/Product";
import { getAdminProductFormInitial } from "../../src/lib/admin-product-form";
import { deleteProductImage } from "../../src/lib/storage-helper";
import { s3 } from "../../src/lib/s3";

test("product copies preserve editable details without sharing identity, inventory or image deletion", async (t) => {
  const mongo = await localMongo();
  process.env.MONGODB_URI = mongo.uri;
  process.env.LIARA_ENDPOINT = "https://storage.example.test";
  process.env.LIARA_BUCKET_NAME = "test-bucket";
  process.env.LIARA_PUBLIC_BASE_URL = "https://images.example.test";
  process.env.LIARA_ACCESS_KEY = "test";
  process.env.LIARA_SECRET_KEY = "test";
  const send = t.mock.method(s3, "send", async () => ({}));
  try {
    await connectDB();
    const original = await ProductModel.create({
      name: "لپ‌تاپ آزمایشی", slug: "test-laptop", slugs: ["old-test-laptop"], brand: "ASUS",
      categoryId: new mongoose.Types.ObjectId(), price: 45000000, stock: 7, reservedStock: 2, rating: 4.5,
      description: "معرفی محصول", seoTitle: "عنوان جستجو", seoDescription: "توضیح جستجو",
      images: ["https://images.example.test/products/shared.webp"], colors: ["#112233"],
      warranty: "۱۸ ماه", discountPercent: 10, badges: [],
      pricing: { mode: "fixed", roundingZeros: 3 },
      specs: { cpu: "Core i7", gpu: "RTX 4060", ram: 16, storage: "1TB SSD", screenSize: 15.6,
        attributes: [{ label: "وزن", value: "۲ کیلوگرم" }] },
    });
    const id = String(original._id);
    const before = JSON.stringify(await ProductModel.findById(id).lean());
    const edit = await getAdminProductFormInitial(id);
    assert.equal(edit?._id, id);
    assert.equal(edit?.stock, 7);
    const copy = await getAdminProductFormInitial(id, true);
    assert.ok(copy && edit);
    const expected = { ...edit, slug: "test-laptop-copy", stock: 0, rating: 0 };
    delete expected._id;
    assert.deepEqual(copy, expected);
    assert.equal(await ProductModel.countDocuments(), 1, "Opening/canceling a copy must not save it");
    copy.specs.ram = 32;
    copy.specs.gpu = "RTX 4070";
    const published = await ProductModel.create({ ...copy, price: copy.fixedPrice, pricing: original.pricing });
    assert.notEqual(String(published._id), id);
    assert.equal(published.reservedStock, 0);
    assert.deepEqual([...published.slugs!], [copy.slug]);
    assert.equal(published.specs.ram, 32);
    assert.equal(JSON.stringify(await ProductModel.findById(id).lean()), before);

    await ProductModel.updateOne({ _id: published._id }, { $set: { slug: "renamed-copy" } });
    assert.equal((await getAdminProductFormInitial(id, true))?.slug, "test-laptop-copy-2",
      "Previous URLs remain reserved after renaming a copy");
    await ProductModel.updateOne({ _id: id }, { $set: { pricing: { mode: "dynamic", currency: "AED", foreignPrice: 2500, markupPercent: 12, roundingZeros: 4 } } });
    const dynamic = await getAdminProductFormInitial(id, true);
    assert.equal(dynamic?.pricingMode, "dynamic");
    assert.equal(dynamic?.currency, "AED");
    assert.equal(dynamic?.foreignPrice, 2500);
    assert.equal(dynamic?.markupPercent, 12);
    assert.equal(dynamic?.roundingZeros, 4);
    assert.equal(dynamic?.fixedPrice, 0);
    assert.equal(await getAdminProductFormInitial("invalid", true), null);
    assert.equal(await getAdminProductFormInitial(String(new mongoose.Types.ObjectId()), true), null);

    for (const reference of ["products/shared.webp", original.images[0], "https://storage.example.test/test-bucket/products/shared.webp"]) {
      assert.deepEqual(await deleteProductImage(reference), { deleted: false, skipped: true });
    }
    await ProductModel.updateOne({ _id: id }, { $set: { images: [] } });
    assert.deepEqual(await deleteProductImage(original.images[0]), { deleted: false, skipped: true }, "A saved copy still owns the image");
    assert.equal(send.mock.callCount(), 0);
    await ProductModel.updateOne({ _id: published._id }, { $set: { images: [] } });
    assert.deepEqual(await deleteProductImage(original.images[0]), { deleted: true, skipped: false });
    assert.equal(send.mock.callCount(), 1);
  } finally {
    await mongoose.disconnect();
    await mongo.stop();
  }
});
