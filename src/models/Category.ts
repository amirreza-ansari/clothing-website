import "server-only";
import mongoose, { Schema, type InferSchemaType, type Model, type Types } from "mongoose";

const categorySchema = new Schema(
  {
    /** Farsi display name, e.g. «لپ‌تاپ گیمینگ». */
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, trim: true, lowercase: true },
    /** Parent category; null for the mega menu's top level (3-level hierarchy). */
    parentId: { type: Schema.Types.ObjectId, ref: "Category", default: null },
    /** Icon identifier (e.g. a Lucide icon name). */
    icon: { type: String, default: null },
    /** Sort position among siblings in the mega menu. */
    order: { type: Number, default: 0 },
  },
  { timestamps: true },
);

categorySchema.index({ slug: 1 }, { unique: true });
categorySchema.index({ parentId: 1, order: 1 });

export type CategoryDocument = InferSchemaType<typeof categorySchema> & {
  _id: Types.ObjectId;
};

export const CategoryModel: Model<CategoryDocument> =
  mongoose.models.Category ?? mongoose.model<CategoryDocument>("Category", categorySchema);
