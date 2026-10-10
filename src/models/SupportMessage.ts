import "server-only";
import mongoose, { Schema, type InferSchemaType, type Model, type Types } from "mongoose";

const attachmentSchema = new Schema(
  {
    key: { type: String, required: true, trim: true },
    url: { type: String, required: true, trim: true },
    name: { type: String, required: true, trim: true },
    contentType: { type: String, required: true, trim: true },
    size: { type: Number, required: true, min: 0 },
  },
  { _id: false },
);

const supportMessageSchema = new Schema(
  {
    threadId: { type: Schema.Types.ObjectId, ref: "SupportThread", required: true, index: true },
    senderType: { type: String, enum: ["user", "admin"], required: true },
    senderUserId: { type: Schema.Types.ObjectId, ref: "User", default: null },
    body: { type: String, default: "", trim: true, maxlength: 5000 },
    attachments: { type: [attachmentSchema], default: [] },
    orderId: { type: Schema.Types.ObjectId, ref: "Order", default: null },
    deletedAt: { type: Date, default: null },
    deletedBy: { type: String, enum: ["user", "admin"], default: null },
  },
  { timestamps: true },
);

supportMessageSchema.index({ threadId: 1, createdAt: 1 });

export type SupportAttachment = InferSchemaType<typeof attachmentSchema>;
export type SupportMessageDocument = InferSchemaType<typeof supportMessageSchema> & { _id: Types.ObjectId };

export const SupportMessageModel: Model<SupportMessageDocument> =
  mongoose.models.SupportMessage ?? mongoose.model<SupportMessageDocument>("SupportMessage", supportMessageSchema);
