import "server-only";
import mongoose, { Schema, type InferSchemaType, type Model, type Types } from "mongoose";

const couponSchema = new Schema({
  code: { type: String, required: true, trim: true, uppercase: true, match: /^[A-Z0-9_-]{3,40}$/ },
  kind: { type: String, enum: ["percent", "fixed"], required: true },
  value: { type: Number, required: true, min: 1, validate: Number.isSafeInteger },
  minSubtotal: { type: Number, default: 0, min: 0, validate: Number.isSafeInteger },
  maxDiscount: { type: Number, default: null, min: 1 },
  startsAt: { type: Date, default: null },
  expiresAt: { type: Date, default: null },
  isActive: { type: Boolean, default: true },
}, { timestamps: true });
couponSchema.index({ code: 1 }, { unique: true });

export type CouponDocument = InferSchemaType<typeof couponSchema> & { _id: Types.ObjectId };
export const CouponModel: Model<CouponDocument> = mongoose.models.Coupon ?? mongoose.model<CouponDocument>("Coupon", couponSchema);
