import "server-only";
import mongoose, { Schema } from "mongoose";
import type { SiteContent } from "@/types/site-content";
const schema = new Schema(
  {
    _id: { type: String, required: true },
    key: { type: String, required: true, unique: true },
    content: { type: Schema.Types.Mixed, required: true },
  },
  { timestamps: true },
);

if (
  mongoose.models.SiteContent &&
  mongoose.models.SiteContent.schema.path("_id")?.instance !== "String"
) {
  // Hot reload can retain the earlier model with Mongoose's default ObjectId.
  // Replace the cached model so the string singleton ID works for reads/writes.
  // This unregisters the model only; stored documents are not deleted.
  mongoose.deleteModel("SiteContent");
}

export const SiteContentModel =
  (mongoose.models.SiteContent as
    | mongoose.Model<{ _id: string; key: string; content: SiteContent }>
    | undefined) ??
  mongoose.model<{ _id: string; key: string; content: SiteContent }>(
    "SiteContent",
    schema,
  );
