import "server-only";
import mongoose, { Schema, type InferSchemaType, type Model, type Types } from "mongoose";
import { MAX_PRODUCT_ATTRIBUTES, PRODUCT_BADGES } from "@/types/product";
import { calculateFinalPrice } from "@/lib/price-rounding";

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
    /** Number of trailing zeros in base and discounted Toman prices. */
    roundingZeros: { type: Number, enum: [0, 1, 2, 3, 4, 5], default: 0 },
    /** Last FX rate used to calculate the Toman price. */
    fxRate: { type: Number, default: null },
    /** Last time the dynamic Toman price was recalculated. */
    fxUpdatedAt: { type: Date, default: null },
  },
  { _id: false },
);

function requiresLaptopSpecs(this: { attributes?: unknown[] }) {
  return !this.attributes?.length;
}

const specsSchema = new Schema(
  {
    attributes: {
      type: [new Schema({
        label: { type: String, required: true, trim: true, maxlength: 80 },
        value: { type: String, required: true, trim: true, maxlength: 300 },
      }, { _id: false })],
      default: undefined,
      validate: (items: unknown[]) => !items || items.length <= MAX_PRODUCT_ATTRIBUTES,
    },
    cpu: { type: String, required: requiresLaptopSpecs, default: "", trim: true },
    gpu: { type: String, required: requiresLaptopSpecs, default: "", trim: true },
    /** RAM size in gigabytes. */
    ram: { type: Number, required: true, default: 0, min: 0 },
    /** Storage description, e.g. «۱ ترابایت SSD NVMe». */
    storage: { type: String, required: requiresLaptopSpecs, default: "", trim: true },
    /** Screen size in inches. */
    screenSize: { type: Number, required: true, default: 0, min: 0 },
  },
  { _id: false },
);

const productSchema = new Schema(
  {
    description: { type: String, default: "", trim: true, maxlength: 12000 },
    seoTitle: { type: String, default: "", trim: true, maxlength: 160 },
    seoDescription: { type: String, default: "", trim: true, maxlength: 320 },
    /** Farsi display name, e.g. «لپ‌تاپ ایسوس ROG Strix G16». */
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, trim: true, lowercase: true },
    // Includes current and previously published slugs. Missing on legacy rows.
    slugs: { type: [String], default: undefined },
    brand: { type: String, required: true, trim: true, maxlength: 100 },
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

/** Payable unit price after discount and the product's rounding preference. */
productSchema.virtual("finalPrice").get(function roundedFinalPrice() {
  return calculateFinalPrice(this.price, this.discountPercent, this.pricing?.roundingZeros ?? 0);
});

productSchema.index({ slug: 1 }, { unique: true });
productSchema.index({ slugs: 1 }, { unique: true, sparse: true });
productSchema.index({ categoryId: 1 });
productSchema.index({ brand: 1 });
productSchema.index({ createdAt: -1 });
productSchema.index({ "pricing.mode": 1, "pricing.fxUpdatedAt": 1 });

productSchema.pre("validate", function () {
  if (this.slug) this.slugs = [...new Set([...(this.slugs ?? []), this.slug])];
});

export type ProductDocument = InferSchemaType<typeof productSchema> & {
  _id: Types.ObjectId;
  /** Virtual: price after discount, in Tomans. */
  finalPrice: number;
};

const cachedProductModel = mongoose.models.Product as Model<ProductDocument> | undefined;

if (cachedProductModel && (!cachedProductModel.schema.path("slugs") || !cachedProductModel.schema.path("seoTitle") || Boolean(cachedProductModel.schema.path("brand").options.enum) || !cachedProductModel.schema.path("reservedStock") || !cachedProductModel.schema.path("specs.attributes") || !cachedProductModel.schema.path("pricing.roundingZeros"))) {
  // Refresh old development models so newly added fields are persisted.
  mongoose.deleteModel("Product");
}

export const ProductModel: Model<ProductDocument> =
  (mongoose.models.Product as Model<ProductDocument> | undefined) ??
  mongoose.model<ProductDocument>("Product", productSchema);

// Existing development models must also pick up changes to price calculation.
Object.assign(ProductModel.schema.virtuals, { finalPrice: productSchema.virtualpath("finalPrice") });
