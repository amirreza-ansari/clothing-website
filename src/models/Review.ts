import "server-only";
import mongoose, { Schema, type InferSchemaType, type Model, type Types } from "mongoose";

const reviewSchema = new Schema(
  {
    productId: { type: Schema.Types.ObjectId, ref: "Product", required: true },
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    /** Star rating, 1–5. */
    rating: { type: Number, required: true, min: 1, max: 5, validate: Number.isInteger },
    /** Farsi review text. */
    comment: { type: String, required: true, trim: true, minlength: 3, maxlength: 2000 },
    /** Only approved reviews are shown on the PDP. */
    isApproved: { type: Boolean, default: false },
    isRejected: { type: Boolean, default: false },
    // Keep the ownership record after removal to enforce one submission forever.
    isDeleted: { type: Boolean, default: false },
  },
  { timestamps: true },
);

reviewSchema.index({ productId: 1, isApproved: 1, createdAt: -1 });
reviewSchema.index({ userId: 1, productId: 1 }, { unique: true });

export type ReviewDocument = InferSchemaType<typeof reviewSchema> & {
  _id: Types.ObjectId;
};

if (mongoose.models.Review && !mongoose.models.Review.schema.path("isDeleted")) mongoose.deleteModel("Review");

export const ReviewModel: Model<ReviewDocument> =
  mongoose.models.Review ?? mongoose.model<ReviewDocument>("Review", reviewSchema);
