import "server-only";
import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";

const adminNoteSchema = new Schema({
  _id: { type: String, required: true },
  title: { type: String, required: true, trim: true, maxlength: 160 },
  body: { type: String, default: "", maxlength: 5000 },
  url: { type: String, default: "", maxlength: 2000 },
  reminderDate: { type: String, default: "" },
  renewalDate: { type: String, default: "" },
  lastCheckedAt: { type: Date, default: null },
  completed: { type: Boolean, default: false },
  deleted: { type: Boolean, default: false },
}, { timestamps: true });

export type AdminNoteDocument = InferSchemaType<typeof adminNoteSchema>;
export const AdminNoteModel: Model<AdminNoteDocument> = mongoose.models.AdminNote ?? mongoose.model<AdminNoteDocument>("AdminNote", adminNoteSchema);
