import "server-only";
import mongoose, { Schema } from "mongoose";
const postSchema = new Schema(
  {
    slug: { type: String, required: true },
    slugs: { type: [String], required: true },
    legacyKey: { type: String },
    sourceProductId: { type: String },
    generationId: { type: String },
    title: { type: String, required: true },
    summary: String,
    body: { type: Schema.Types.Mixed, required: true },
    searchText: String,
    cover: String,
    coverAlt: String,
    author: String,
    authorBio: String,
    categoryId: { type: String, default: "" },
    tags: [String],
    status: {
      type: String,
      enum: ["draft", "published", "scheduled", "trash"],
      default: "draft",
    },
    publishAt: Date,
    seoTitle: String,
    seoDescription: String,
    commentsEnabled: { type: Boolean, default: true },
  },
  { timestamps: true },
);
postSchema.index({ slugs: 1 }, { unique: true });
postSchema.index({ legacyKey: 1 }, { unique: true, sparse: true });
postSchema.index({ status: 1, publishAt: -1, _id: -1 });
postSchema.index({ categoryId: 1, status: 1, publishAt: -1 });
const categorySchema = new Schema(
  {
    name: { type: String, required: true },
    slug: { type: String, required: true, unique: true },
  },
  { timestamps: true },
);
const commentSchema = new Schema(
  {
    postId: { type: String, required: true },
    name: String,
    email: { type: String, select: false },
    text: String,
    reply: { type: String, default: "" },
    status: {
      type: String,
      enum: ["pending", "approved", "rejected"],
      default: "pending",
    },
  },
  { timestamps: true },
);
commentSchema.index({ postId: 1, status: 1, createdAt: -1 });
commentSchema.index({ status: 1, createdAt: -1 });
const guardSchema = new Schema({
  _id: String,
  count: { type: Number, default: 0 },
  expiresAt: Date,
});
guardSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
if (mongoose.models.BlogPost && !mongoose.models.BlogPost.schema.path("generationId")) mongoose.deleteModel("BlogPost");
export const BlogPostModel =
  mongoose.models.BlogPost || mongoose.model("BlogPost", postSchema);
export const BlogCategoryModel =
  mongoose.models.BlogCategory ||
  mongoose.model("BlogCategory", categorySchema);
export const BlogCommentModel =
  mongoose.models.BlogComment || mongoose.model("BlogComment", commentSchema);
export const BlogGuardModel =
  mongoose.models.BlogGuard || mongoose.model("BlogGuard", guardSchema);
