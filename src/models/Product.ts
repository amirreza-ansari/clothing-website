import "server-only";
import mongoose, { Schema, type InferSchemaType, type Model, type Types } from "mongoose";
import { PRODUCT_BADGES, PRODUCT_BRANDS } from "@/types/product";

const pricingSchema = new Schema(
  {
    /** `fixed` uses the entered Toman price; `dynamic` recalculates it from FX. */
    mode: { type: String, enum: ["fixed", "dynamic"], default: "fixed" },
    /** Source currency for dynamic pricing. */
    currency: { type: String, enum: ["USD", "AED"], default: null },
    /** Admin-entered product price in the selected foreign currency. */
    foreignPrice: { type: Number, default: 0, min: 0 },
    /** Percentage markup applied on top of the FX conversion. */
    markupPercent: { type: Number, default: 0, min: 0 },
    /** Last FX rate used to calculate the Toman price. */
    fxRate: { type: Number, default: null },
    /** Last time the dynamic Toman price was recalculated. */
    fxUpdatedAt: { type: Date, default: null },
  },
  { _id: false },
);

const specsSchema = new Schema(
  {
    cpu: { type: String, required: true, trim: true },
    gpu: { type: String, required: true, trim: true },
    /** RAM size in gigabytes. */
    ram: { type: Number, required: true, min: 0 },
    /** Storage description, e.g. «۱ ترابایت SSD NVMe». */
    storage: { type: String, required: true, trim: true },
    /** Screen size in inches. */
    screenSize: { type: Number, required: true, min: 0 },
  },
  { _id: false },
);

const productSchema = new Schema(
  {
    /** Farsi display name, e.g. «لپ‌تاپ ایسوس ROG Strix G16». */
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, trim: true, lowercase: true },
    brand: { type: String, required: true, enum: PRODUCT_BRANDS },
    /** Base price in Tomans. */
    price: { type: Number, required: true, min: 0 },
    /** Pricing mode and, for dynamic products, FX source metadata. */
    pricing: { type: pricingSchema, default: () => ({}) },
    discountPercent: { type: Number, default: 0, min: 0, max: 100 },
    stock: { type: Number, default: 0, min: 0 },
    reservedStock: { type: Number, default: 0, min: 0 },
    /** Image URLs; the first entry is the primary image. */
    images: { type: [String], default: [] },
    /** Color slugs or hex values, e.g. ["#1F2937", "silver"]. */
    colors: { type: [String], default: [] },
    categoryId: { type: Schema.Types.ObjectId, ref: "Category", required: true },
    specs: { type: specsSchema, required: true },
    /** Warranty description, e.g. «۱۸ ماه گارانتی سازگار ارقام». */
    warranty: { type: String, required: true, trim: true },
    badges: { type: [String], enum: PRODUCT_BADGES, default: [] },
    rating: { type: Number, default: 0, min: 0, max: 5 },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  },
);

/** Price after discount, rounded to whole Tomans. */
productSchema.virtual("finalPrice").get(function () {
  return Math.round(this.price * (1 - this.discountPercent / 100));
});

productSchema.index({ slug: 1 }, { unique: true });
productSchema.index({ categoryId: 1 });
productSchema.index({ brand: 1 });
productSchema.index({ createdAt: -1 });
productSchema.index({ "pricing.mode": 1, "pricing.fxUpdatedAt": 1 });

export type ProductDocument = InferSchemaType<typeof productSchema> & {
  _id: Types.ObjectId;
  /** Virtual: price after discount, in Tomans. */
  finalPrice: number;
};

const cachedProductModel = mongoose.models.Product as Model<ProductDocument> | undefined;

if (cachedProductModel && !cachedProductModel.schema.path("reservedStock")) {
  // A dev-server hot reload can leave the pre-dynamic-pricing Product model
  // registered. Reusing it would silently discard the new `pricing` field.
  mongoose.deleteModel("Product");
}

export const ProductModel: Model<ProductDocument> =
  (mongoose.models.Product as Model<ProductDocument> | undefined) ??
  mongoose.model<ProductDocument>("Product", productSchema);
