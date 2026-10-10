import "server-only";
import mongoose, { Schema, type InferSchemaType, type Model, type Types } from "mongoose";

export const SUPPORT_STATUSES = ["open", "pending", "closed"] as const;
export const SUPPORT_CATEGORIES = ["order", "payment", "product", "technical", "other"] as const;
export const SUPPORT_PRIORITIES = ["low", "normal", "high"] as const;

const supportThreadSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    subject: { type: String, required: true, trim: true, maxlength: 160 },
    category: { type: String, enum: SUPPORT_CATEGORIES, default: "other" },
    priority: { type: String, enum: SUPPORT_PRIORITIES, default: "normal" },
    status: { type: String, enum: SUPPORT_STATUSES, default: "open", index: true },
    orderId: { type: Schema.Types.ObjectId, ref: "Order", default: null },
    lastMessageAt: { type: Date, default: Date.now, index: true },
    lastMessagePreview: { type: String, default: "", maxlength: 220 },
    lastSenderType: { type: String, enum: ["user", "admin"], default: "user" },
    unreadForAdmin: { type: Number, default: 1, min: 0 },
    unreadForUser: { type: Number, default: 0, min: 0 },
    closedAt: { type: Date, default: null },
    closedBy: { type: String, enum: ["user", "admin"], default: null },
  },
  { timestamps: true },
);

supportThreadSchema.index({ userId: 1, lastMessageAt: -1 });
supportThreadSchema.index({ status: 1, lastMessageAt: -1 });

export type SupportThreadDocument = InferSchemaType<typeof supportThreadSchema> & { _id: Types.ObjectId };

export const SupportThreadModel: Model<SupportThreadDocument> =
  mongoose.models.SupportThread ?? mongoose.model<SupportThreadDocument>("SupportThread", supportThreadSchema);
