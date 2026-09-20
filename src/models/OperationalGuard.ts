import "server-only";
import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";
const schema = new Schema({
  _id: { type: String, required: true },
  count: { type: Number, default: 0 },
  owner: { type: String, default: "" },
  expiresAt: { type: Date, required: true },
});
schema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
export const OperationalGuardModel: Model<InferSchemaType<typeof schema>> = mongoose.models.OperationalGuard ?? mongoose.model("OperationalGuard", schema);
