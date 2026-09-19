import "server-only";
import mongoose, { Schema, type InferSchemaType } from "mongoose";
const schema = new Schema({
  name: { type: String, required: true, trim: true, maxlength: 100 },
  key: { type: String, required: true, unique: true },
  label: { type: String, required: true, trim: true, maxlength: 100 },
  image: { type: String, default: "" },
  categoryIds: { type: [Schema.Types.ObjectId], ref: "Category", default: [] },
  showOnHome: { type: Boolean, default: false },
  active: { type: Boolean, default: true },
  order: { type: Number, default: 0, min: 0 },
}, { timestamps: true });
type BrandDocument = InferSchemaType<typeof schema>;
export const BrandModel: mongoose.Model<BrandDocument> = (mongoose.models.Brand as mongoose.Model<BrandDocument> | undefined)
  ?? mongoose.model<BrandDocument>("Brand", schema);
