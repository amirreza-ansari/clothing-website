import "server-only";
import mongoose, { Schema, type InferSchemaType, type Model, type Types } from "mongoose";

const categorySchema = new Schema(
  {
    filterSettings: {
      type: new Schema({
        autoDiscover: { type: Boolean, default: true },
        rules: { type: [new Schema({
          key: { type: String, required: true, maxlength: 90 },
          label: { type: String, required: true, maxlength: 80 },
          enabled: { type: Boolean, default: true },
          values: { type: [String], default: [] },
        }, { _id: false })], default: [] },
      }, { _id: false }),
      default: () => ({ autoDiscover: true, rules: [] }),
    },
    description: { type: String, default: "", trim: true, maxlength: 12000 },
    seoTitle: { type: String, default: "", trim: true, maxlength: 160 },
    seoDescription: { type: String, default: "", trim: true, maxlength: 320 },
    /** Farsi display name, e.g. «لپ‌تاپ گیمینگ». */
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, trim: true, lowercase: true },
    /** Parent category; null for the mega menu's top level (3-level hierarchy). */
    parentId: { type: Schema.Types.ObjectId, ref: "Category", default: null },
    /** Icon identifier (e.g. a Lucide icon name). */
    icon: { type: String, default: null },
    image: { type: String, default: "" },
    showOnHome: { type: Boolean, default: true },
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

if (mongoose.models.Category && (!mongoose.models.Category.schema.path("filterSettings") || !mongoose.models.Category.schema.path("image") || !mongoose.models.Category.schema.path("seoTitle"))) mongoose.deleteModel("Category");

export const CategoryModel: Model<CategoryDocument> =
  mongoose.models.Category ?? mongoose.model<CategoryDocument>("Category", categorySchema);
