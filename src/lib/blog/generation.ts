import "server-only";
import { createHash } from "node:crypto";
import { Types } from "mongoose";
import { connectDB } from "@/lib/db";
import { getProductSpecItems } from "@/lib/product-specs";
import { safeLink } from "@/lib/admin-validation";
import { ProductModel } from "@/models/Product";
import { CategoryModel } from "@/models/Category";
import { BlogPostModel, BlogCategoryModel } from "@/models/Blog";
import { BlogGenerationModel, type BlogGeneration } from "@/models/BlogGeneration";
import type { BlogGenerationRequest, BlogGenerationStatus, BlogGenerationReview } from "@/types/blog-generation";
import { generationSlug, validateGeneratedArticle, type GenerationProduct } from "./generation-contract";
import { generateArticle, generationConfig, GenerationFailure, GENERATION_MESSAGES, ARTICLE_LEASE_MS } from "./generation-provider";
import { migrateBlog } from "./migrate";

const preparations = new WeakMap<object, Promise<void>>();
async function prepare() {
  const connection = await connectDB();
  const database = connection.connection.db!;
  let pending = preparations.get(database);
  if (!pending) {
    pending = (async () => {
      await migrateBlog();
      // Once per connection, shared across concurrent requests. Failures can retry.
      await BlogGenerationModel.createIndexes();
    })().catch((error) => { preparations.delete(database); throw error; });
    preparations.set(database, pending);
  }
  await pending;
}
type StatusJob = Pick<BlogGeneration, "_id" | "productId" | "status" | "draftId" | "expiresAt" | "errorCode" | "result">;
// Polls never transfer the private source excerpts, product snapshot or review data.
const STATUS_FIELDS = "productId status draftId expiresAt errorCode result";
async function expire(productId: string) {
  await BlogGenerationModel.updateMany({ productId, status: "running", expiresAt: { $lte: new Date() } }, {
    $set: { status: "failed", errorCode: "timeout" }, $unset: { activeProduct: 1 },
  });
}
async function materialize(job: StatusJob) {
  if (job.status !== "completed" || !job.result) return;
  // The job's durable result is the commit point. A crash between these writes
  // is repaired by either POST replay or GET polling, including on standalone MongoDB.
  await BlogPostModel.updateOne({ _id: job.draftId }, {
    $setOnInsert: { ...job.result, sourceProductId: job.productId, generationId: job._id },
  }, { upsert: true, timestamps: false });
}
async function status(job: StatusJob): Promise<BlogGenerationStatus> {
  await materialize(job);
  return {
    id: job._id, productId: job.productId, status: job.status as BlogGenerationStatus["status"],
    ...(job.status === "completed" ? { draftId: job.draftId } : {}),
    ...(job.status === "failed" ? { error: GENERATION_MESSAGES[job.errorCode ?? "provider"] ?? GENERATION_MESSAGES.provider } : {}),
  };
}
async function resolveStatus(job: StatusJob | null): Promise<BlogGenerationStatus | null> {
  if (!job) return null;
  const now = new Date();
  if (job.status === "running" && job.expiresAt <= now) {
    // Only expired jobs need a write. Recheck atomically so a concurrent commit wins.
    const expired = await BlogGenerationModel.findOneAndUpdate({ _id: job._id, status: "running", expiresAt: { $lte: now } }, {
      $set: { status: "failed", errorCode: "timeout" }, $unset: { activeProduct: 1 },
    }, { returnDocument: "after", projection: STATUS_FIELDS }).lean();
    job = expired ?? await BlogGenerationModel.findById(job._id).select(STATUS_FIELDS).lean();
  }
  return job ? status(job) : null;
}
export async function getGeneration(id: string) {
  await connectDB();
  return resolveStatus(await BlogGenerationModel.findById(id).select(STATUS_FIELDS).lean());
}
export async function latestGeneration(productId: string) {
  await connectDB();
  return resolveStatus(await BlogGenerationModel.findOne({ productId }).sort({ createdAt: -1 }).select(STATUS_FIELDS).lean());
}
export async function generateProductDraft(
  request: BlogGenerationRequest,
  provider = generateArticle,
  schedule?: (work: () => Promise<void>) => void,
): Promise<BlogGenerationStatus> {
  await prepare();
  const requestHash = createHash("sha256").update(JSON.stringify(request)).digest("hex");
  const previous = await BlogGenerationModel.findById(request.idempotencyKey).select("requestHash").lean();
  if (previous) {
    if (previous.requestHash !== requestHash) throw new GenerationFailure("conflict", 409);
    return (await getGeneration(previous._id))!;
  }
  const config = generationConfig();
  const product = await ProductModel.findById(request.productId).select("updatedAt name slug brand categoryId specs warranty images").lean();
  if (!product) throw new GenerationFailure("missing", 404);
  if (product.updatedAt.toISOString() !== request.productVersion) throw new GenerationFailure("stale", 409);
  const category = await CategoryModel.findById(product.categoryId).select("name").lean();
  const snapshot: GenerationProduct = {
    id: String(product._id), version: product.updatedAt.toISOString(), name: product.name,
    slug: product.slug, brand: product.brand, category: category?.name ?? "",
    specs: getProductSpecItems(product.specs), warranty: product.warranty,
    images: [...new Set(product.images.map((url) => { try { return safeLink(url); } catch { return ""; } }).filter(Boolean))].slice(0, 10),
  };
  const categories = (await BlogCategoryModel.find().select("name").sort({ name: 1 }).limit(100).lean()).map((c) => ({ id: String(c._id), name: String(c.name) }));
  await expire(request.productId);
  let job: BlogGeneration;
  try {
    job = (await BlogGenerationModel.create({
      _id: request.idempotencyKey, productId: request.productId, activeProduct: request.productId,
      productVersion: request.productVersion, requestHash, status: "running", expiresAt: new Date(Date.now() + ARTICLE_LEASE_MS),
      snapshot, notes: request.notes, sources: request.sources, model: config.model, draftId: String(new Types.ObjectId()),
    })).toObject();
  } catch (error) {
    if (!(error && typeof error === "object" && "code" in error && error.code === 11000)) throw error;
    const same = await BlogGenerationModel.findById(request.idempotencyKey).select(`${STATUS_FIELDS} requestHash`).lean();
    if (same) {
      if (same.requestHash !== requestHash) throw new GenerationFailure("conflict", 409);
      return status(same);
    }
    const active = await BlogGenerationModel.findOne({ activeProduct: request.productId }).select(STATUS_FIELDS).lean();
    if (active) return status(active);
    throw new GenerationFailure("conflict", 409);
  }
  // Only the request that acquired the unique lease schedules a provider call.
  // Replays and concurrent clicks return the persisted status above.
  if (schedule) {
    schedule(async () => { await execute(); });
    return status(job);
  }
  return execute();

  async function execute(): Promise<BlogGenerationStatus> {
    try {
      const result = await provider(snapshot, request, categories);
      // Record reported usage even when validation subsequently rejects the output.
      await BlogGenerationModel.updateOne({ _id: job._id, status: "running" }, { $set: { usage: result.usage } });
      let validated: ReturnType<typeof validateGeneratedArticle>;
      try { validated = validateGeneratedArticle(result.article, snapshot, request, categories); }
      catch { throw new GenerationFailure("invalid_output"); }
      const current = await ProductModel.findById(request.productId).select("updatedAt").lean();
      if (!current) throw new GenerationFailure("missing", 404);
      if (current.updatedAt.toISOString() !== request.productVersion) throw new GenerationFailure("stale", 409);
      if (validated.post.categoryId && !(await BlogCategoryModel.exists({ _id: validated.post.categoryId }))) validated.post.categoryId = "";
      const slug = generationSlug(validated.post.slug, job.draftId);
      const now = new Date();
      // Full ObjectId suffix also avoids collisions with old reserved slugs.
      if (await BlogPostModel.exists({ slugs: slug })) throw new GenerationFailure("conflict", 409);
      const committed = await BlogGenerationModel.findOneAndUpdate({ _id: job._id, status: "running", expiresAt: { $gt: now } }, {
        $set: { status: "completed", result: { ...validated.post, slug, slugs: [slug], createdAt: now, updatedAt: now }, warnings: validated.warnings },
        $unset: { activeProduct: 1 },
      }, { returnDocument: "after" }).lean();
      if (!committed) {
        await expire(request.productId);
        return (await getGeneration(job._id))!;
      }
      return status(committed);
    } catch (error) {
      // Never change a committed result into a failure if materialization failed.
      await BlogGenerationModel.updateOne({ _id: job._id, status: "running" }, {
        $set: { status: "failed", errorCode: error instanceof GenerationFailure ? error.code : "provider" },
        $unset: { activeProduct: 1 },
      });
      return (await getGeneration(job._id))!;
    }
  }
}
export async function generationReview(postId: string): Promise<BlogGenerationReview | null> {
  await connectDB();
  const job = await BlogGenerationModel.findOne({ draftId: postId, status: "completed" })
    .select("productId model productVersion notes sources warnings").lean();
  if (!job) return null;
  const product = await ProductModel.findById(job.productId).select("updatedAt").lean();
  return {
    model: job.model, productVersion: job.productVersion, notes: job.notes,
    sources: job.sources.map((s) => ({ title: s.title ?? "", url: s.url ?? "", excerpt: s.excerpt ?? "" })),
    warnings: job.warnings, productChanged: product?.updatedAt.toISOString() !== job.productVersion,
  };
}
