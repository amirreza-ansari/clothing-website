import "server-only";
import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";

const usageSchema = new Schema({
  _id: { type: String, required: true },
  chargedMilli: { type: Number, default: 0 },
  calls: { type: Number, default: 0 },
  errorCount: { type: Number, default: 0 },
  inputTokens: { type: Number, default: 0 },
  outputTokens: { type: Number, default: 0 },
  halted: { type: Boolean, default: false },
  // Only pending reservation IDs and amounts; never prompts or answers.
  pending: { type: Schema.Types.Mixed, default: () => ({}) },
}, { timestamps: true });

const guardSchema = new Schema({
  _id: { type: String, required: true },
  count: { type: Number, default: 0 },
  activeUntil: { type: Date, default: () => new Date(0) },
  activeRequest: { type: String, default: "" },
  requests: { type: [String], default: [] },
  expiresAt: { type: Date, required: true },
});
guardSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const ChatUsageModel: Model<InferSchemaType<typeof usageSchema>> =
  mongoose.models.ChatUsage ?? mongoose.model("ChatUsage", usageSchema);
export const ChatGuardModel: Model<InferSchemaType<typeof guardSchema>> =
  mongoose.models.ChatGuard ?? mongoose.model("ChatGuard", guardSchema);
