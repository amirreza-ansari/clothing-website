import assert from "node:assert/strict";
import test from "node:test";
import mongoose, { Schema } from "mongoose";

test("site content replaces a stale ObjectId model after a schema hot reload", async (t) => {
  // Reproduce the model retained by an already-running development server.
  const staleModel = mongoose.model(
    "SiteContent",
    new Schema({ key: String, content: Schema.Types.Mixed }),
  );
  t.after(() => mongoose.deleteModel("SiteContent"));
  assert.throws(
    () => staleModel.findOne({ _id: "storefront" }).cast(),
    /Cast to ObjectId failed/,
  );

  const { SiteContentModel } = await import("../src/models/SiteContent");

  assert.equal(SiteContentModel.schema.path("_id").instance, "String");
  assert.notEqual(SiteContentModel, staleModel);
  assert.equal(mongoose.models.SiteContent, SiteContentModel);
  assert.deepEqual(SiteContentModel.findOne({ _id: "storefront" }).cast(), {
    _id: "storefront",
  });
  assert.deepEqual(
    SiteContentModel.updateOne(
      { _id: "storefront" },
      { $set: { "content.storeName": "لامرد لپ‌تاپ" } },
    ).cast(),
    { _id: "storefront" },
  );
  await new SiteContentModel({
    _id: "storefront",
    key: "storefront",
    content: { storeName: "لامرد لپ‌تاپ" },
  }).validate();
});
