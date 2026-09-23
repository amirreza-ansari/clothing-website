import "server-only";
import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";

const schema = new Schema({
  _id: { type: String, required: true },
  productId: { type: String, required: true },
  // Sparse unique lease: only running jobs carry this field.
  activeProduct: { type: String },
  productVersion: { type: String, required: true },
  requestHash: { type: String, required: true },
  status: { type: String, enum: ["running", "completed", "failed"], required: true },
  expiresAt: { type: Date, required: true },
  snapshot: { type: Schema.Types.Mixed, required: true },
  notes: { type: String, default: "" },
  sources: { type: [new Schema({ title: String, url: String, excerpt: String }, { _id: false })], default: [] },
  model: { type: String, required: true },
  draftId: { type: String, required: true },
  // Commit the validated result atomically before materializing the draft.
  // Recovery uses $setOnInsert and can never overwrite an editor's work.
  result: Schema.Types.Mixed,
  warnings: { type: [String], default: [] },
  usage: { input: Number, output: Number },
  errorCode: String,
}, { timestamps: true });
schema.index({ activeProduct: 1 }, { unique: true, sparse: true });
schema.index({ productId: 1, createdAt: -1 });
schema.index({ draftId: 1 });
export type BlogGeneration = InferSchemaType<typeof schema>;
export const BlogGenerationModel: Model<BlogGeneration> = (mongoose.models.BlogGeneration as Model<BlogGeneration> | undefined)
  ?? mongoose.model<BlogGeneration>("BlogGeneration", schema);
