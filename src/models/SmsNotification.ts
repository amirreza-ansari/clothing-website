import "server-only";
import mongoose, { Schema, type InferSchemaType, type Model, type Types } from "mongoose";

const smsNotificationSchema = new Schema(
  {
    idempotencyKey: { type: String, required: true, unique: true, trim: true },
    kind: { type: String, enum: ["paid", "shipped", "delivered"], required: true },
    orderId: { type: Schema.Types.ObjectId, ref: "Order", required: true },
    receptor: { type: String, required: true, trim: true },
    template: { type: String, required: true, trim: true },
    token: { type: String, default: null },
    token2: { type: String, default: null },
    token3: { type: String, default: null },
    status: { type: String, enum: ["pending", "sending", "sent", "failed"], default: "pending" },
    attempts: { type: Number, default: 0, min: 0 },
    nextAttemptAt: { type: Date, default: null },
    leaseUntil: { type: Date, default: null },
    providerMessageId: { type: String, default: null },
    lastError: { type: String, default: null },
    sentAt: { type: Date, default: null },
  },
  { timestamps: true },
);

smsNotificationSchema.index({ status: 1, nextAttemptAt: 1, leaseUntil: 1 });
smsNotificationSchema.index({ orderId: 1, createdAt: -1 });

export type SmsNotificationDocument = InferSchemaType<typeof smsNotificationSchema> & { _id: Types.ObjectId };
export const SmsNotificationModel: Model<SmsNotificationDocument> =
  mongoose.models.SmsNotification ?? mongoose.model<SmsNotificationDocument>("SmsNotification", smsNotificationSchema);
