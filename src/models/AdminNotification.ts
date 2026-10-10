import "server-only";
import mongoose, { Schema, type InferSchemaType, type Model, type Types } from "mongoose";

export const ADMIN_NOTIFICATION_TYPES = ["purchase", "message"] as const;
export type AdminNotificationType = (typeof ADMIN_NOTIFICATION_TYPES)[number];

const adminNotificationSchema = new Schema(
  {
    type: { type: String, enum: ADMIN_NOTIFICATION_TYPES, required: true },
    entityId: { type: Schema.Types.ObjectId, required: true },
    title: { type: String, required: true, trim: true, maxlength: 160 },
    body: { type: String, required: true, trim: true, maxlength: 300 },
    href: { type: String, required: true, trim: true, maxlength: 300 },
  },
  { timestamps: true },
);

adminNotificationSchema.index({ createdAt: -1 });
adminNotificationSchema.index({ type: 1, entityId: 1 }, { unique: true });

export type AdminNotificationDocument = InferSchemaType<typeof adminNotificationSchema> & {
  _id: Types.ObjectId;
};

export const AdminNotificationModel: Model<AdminNotificationDocument> =
  mongoose.models.AdminNotification ?? mongoose.model<AdminNotificationDocument>("AdminNotification", adminNotificationSchema);
