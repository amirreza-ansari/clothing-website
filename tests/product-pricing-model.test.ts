import assert from "node:assert/strict";
import test from "node:test";
import mongoose, { Schema } from "mongoose";

test("a running development server replaces the cached pre-rounding discount calculation", async (t) => {
  const schema = new Schema({ slugs: [String], seoTitle: String, brand: String, reservedStock: Number, specs: { attributes: [String] },
    price: Number, discountPercent: Number, pricing: { roundingZeros: Number } });
  schema.virtual("finalPrice").get(function () {
    return Math.round(this.price! * (1 - this.discountPercent! / 100));
  });
  const cached = mongoose.model("Product", schema);
  const document = new cached({ price: 98743500, discountPercent: 7, pricing: { roundingZeros: 2 } });
  assert.equal(document.get("finalPrice"), 91831455);
  t.after(() => mongoose.deleteModel("Product"));
  const { ProductModel } = await import("../src/models/Product");
  assert.equal(ProductModel, cached);
  assert.equal(document.get("finalPrice"), 91831500);
  assert.equal(new ProductModel({ price: 98743500, discountPercent: 7, pricing: { roundingZeros: 2 } }).finalPrice, 91831500);
});
