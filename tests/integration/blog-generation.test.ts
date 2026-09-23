import assert from "node:assert/strict";
import test from "node:test";
import { randomUUID } from "node:crypto";
import mongoose from "mongoose";
import { connectDB } from "../../src/lib/db";
import { generateProductDraft, getGeneration, latestGeneration, generationReview } from "../../src/lib/blog/generation";
import { GenerationFailure } from "../../src/lib/blog/generation-provider";
import { BlogGenerationModel } from "../../src/models/BlogGeneration";
import { BlogPostModel } from "../../src/models/Blog";
import { ProductModel } from "../../src/models/Product";
import { CategoryModel } from "../../src/models/Category";
import { findPost } from "../../src/lib/blog/data";
import { articleFixture, generationRequest } from "../fixtures/blog-generation";

const uri = process.env.BLOG_GENERATION_TEST_MONGODB_URI;
test("generation persistence, concurrency, recovery, failure and editorial isolation", { skip: !uri }, async (t) => {
  const target = new URL(uri!);
  assert.ok(["localhost", "127.0.0.1"].includes(target.hostname) && target.pathname.endsWith("_test"));
  Object.assign(process.env, { MONGODB_URI: uri!, BLOG_AI_ENABLED: "true", GAPGPT_API_KEY: "integration-only", GAPGPT_BASE_URL: "https://api.gapgpt.app/v1" });
  await connectDB();
  const prepareIndexes = t.mock.method(BlogGenerationModel, "createIndexes");
  assert.equal((await mongoose.connection.db!.listCollections().toArray()).length, 0, "Use an empty disposable database");
  try {
    const category = await CategoryModel.create({ name: "لپ‌تاپ", slug: "test-laptops" });
    const product = await ProductModel.create({ name: "لپ‌تاپ آزمایشی", slug: "test-product", brand: "ASUS", categoryId: category._id, price: 10000000,
      specs: { cpu: "Intel", gpu: "Intel", ram: 16, storage: "SSD", screenSize: 15 }, warranty: "۱۸ ماه", images: ["/images/hero/laptop-2026.png"] });
    const request = { ...generationRequest, productId: String(product._id), productVersion: product.updatedAt.toISOString(), idempotencyKey: randomUUID() };
    let calls = 0;
    const provider: Parameters<typeof generateProductDraft>[1] = async (snapshot) => { calls++; return { article: articleFixture(snapshot), usage: { input: 100, output: 500 } }; };
    const first = await generateProductDraft(request, provider);
    assert.equal(first.status, "completed");
    const draft = await BlogPostModel.findById(first.draftId).lean();
    assert.equal(draft!.status, "draft");
    assert.equal(draft!.publishAt, null);
    assert.equal(await findPost(draft!.slug), null);
    assert.equal((await generationReview(first.draftId!))!.sources.length, 1);
    assert.equal((await generateProductDraft(request, provider)).draftId, first.draftId);
    assert.equal(calls, 1);
    await assert.rejects(generateProductDraft({ ...request, notes: "changed" }, provider), /conflict/);
    await assert.rejects(generateProductDraft({ ...request, productVersion: "2020-01-01T00:00:00.000Z", idempotencyKey: randomUUID() }, provider), /stale/);
    await BlogPostModel.updateOne({ _id: first.draftId }, { $set: { title: "ویرایش انسانی", status: "published", publishAt: new Date() } });
    await getGeneration(first.id);
    assert.equal((await BlogPostModel.findById(first.draftId).lean())!.title, "ویرایش انسانی");
    assert.ok(await findPost(draft!.slug));

    let release!: () => void;
    let entered!: () => void;
    const gate = new Promise<void>((resolve) => { release = resolve; });
    const started = new Promise<void>((resolve) => { entered = resolve; });
    const concurrentRequest = { ...request, idempotencyKey: randomUUID() };
    const active = generateProductDraft(concurrentRequest, async (snapshot) => { calls++; entered(); await gate; return { article: articleFixture(snapshot), usage: undefined }; });
    await started;
    // A healthy poll is a single projected read, without any database writes.
    const operations: { method: string; args: unknown[] }[] = [];
    mongoose.set("debug", (collection, method, ...args) => {
      if (collection === BlogGenerationModel.collection.name) operations.push({ method, args });
    });
    try {
      assert.equal((await getGeneration(concurrentRequest.idempotencyKey))!.status, "running");
      assert.deepEqual(operations.map((operation) => operation.method), ["findOne"]);
      const options = operations[0].args[1] as { projection: Record<string, unknown> };
      assert.equal(options.projection.status, 1);
      for (const excluded of ["snapshot", "sources", "notes", "warnings"]) assert.equal(options.projection[excluded], undefined);
      operations.length = 0;
      assert.equal((await latestGeneration(request.productId))!.status, "running");
      assert.deepEqual(operations.map((operation) => operation.method), ["findOne"]);
    } finally { mongoose.set("debug", false); }
    const duplicate = await generateProductDraft({ ...request, idempotencyKey: randomUUID() }, provider);
    assert.equal(duplicate.status, "running");
    assert.equal(duplicate.id, concurrentRequest.idempotencyKey);
    release();
    const completed = await active;
    assert.equal(completed.status, "completed");
    assert.notEqual(completed.draftId, first.draftId);
    assert.notEqual((await BlogPostModel.findById(completed.draftId).lean())!.slug, draft!.slug);

    // HTTP acknowledgement must not wait for the AI. Replays must not schedule twice.
    const work: (() => Promise<void>)[] = [];
    const queuedRequest = { ...request, idempotencyKey: randomUUID() };
    const callsBefore = calls;
    const scheduled = await generateProductDraft(queuedRequest, provider, (run) => { work.push(run); });
    assert.equal(scheduled.status, "running");
    assert.equal(calls, callsBefore);
    assert.equal((await getGeneration(scheduled.id))!.status, "running");
    assert.equal((await generateProductDraft(queuedRequest, provider, (run) => { work.push(run); })).id, scheduled.id);
    assert.equal((await generateProductDraft({ ...request, idempotencyKey: randomUUID() }, provider, (run) => { work.push(run); })).id, scheduled.id);
    assert.equal(work.length, 1);
    await work[0]();
    const finished = await getGeneration(scheduled.id);
    assert.equal(finished!.status, "completed");
    assert.equal(calls, callsBefore + 1);
    assert.equal((await BlogPostModel.findById(finished!.draftId).lean())!.status, "draft");

    const failedWork: (() => Promise<void>)[] = [];
    const scheduledFailure = await generateProductDraft({ ...request, idempotencyKey: randomUUID() }, async () => {
      throw new GenerationFailure("timeout");
    }, (run) => { failedWork.push(run); });
    await failedWork[0]();
    assert.equal((await getGeneration(scheduledFailure.id))!.status, "failed");
    assert.equal((await BlogGenerationModel.findById(scheduledFailure.id).lean())!.activeProduct, undefined);

    const failure = await generateProductDraft({ ...request, idempotencyKey: randomUUID() }, async () => { throw new GenerationFailure("provider"); });
    assert.equal(failure.status, "failed");
    assert.equal(failure.draftId, undefined);
    const invalid = await generateProductDraft({ ...request, idempotencyKey: randomUUID() }, async () => ({ article: {}, usage: undefined }));
    assert.equal(invalid.status, "failed");
    const stale = await generateProductDraft({ ...request, idempotencyKey: randomUUID() }, async (snapshot) => {
      await ProductModel.updateOne({ _id: product._id }, { $set: { name: "تغییر محصول" } });
      return { article: articleFixture(snapshot), usage: undefined };
    });
    assert.equal(stale.status, "failed");
    assert.equal((await generationReview(first.draftId!))!.productChanged, true);

    // Simulate a process dying after committing the result but before inserting its draft.
    const recoveryId = String(new mongoose.Types.ObjectId());
    const job = await BlogGenerationModel.findById(first.id).lean();
    await BlogGenerationModel.create({ ...job, _id: randomUUID(), draftId: recoveryId,
      result: { ...job!.result, slug: `recovered-${recoveryId}`, slugs: [`recovered-${recoveryId}`] } });
    const recovered = await BlogGenerationModel.findOne({ draftId: recoveryId }).lean();
    await getGeneration(recovered!._id);
    assert.equal((await BlogPostModel.findById(recoveryId).lean())!.status, "draft");
    // Expired leases release the product and cannot produce a draft.
    const abandoned = await BlogGenerationModel.create({ ...job, _id: randomUUID(), status: "running", activeProduct: String(product._id), result: undefined,
      draftId: String(new mongoose.Types.ObjectId()), expiresAt: new Date(Date.now() - 1000) });
    assert.equal((await getGeneration(abandoned._id))!.status, "failed");
    assert.equal(await BlogPostModel.findById(abandoned.draftId), null);
    assert.equal(prepareIndexes.mock.callCount(), 1, "Index setup is shared by every generation request on this connection");
    assert.ok((await BlogGenerationModel.listIndexes()).some((index) => index.key.draftId === 1));
  } finally {
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  }
});
