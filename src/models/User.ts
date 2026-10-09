import "server-only";
import mongoose, { Schema, type InferSchemaType, type Model, type Types } from "mongoose";

/** Iranian mobile format: 09xxxxxxxxx (11 digits). */
export const IRANIAN_MOBILE_REGEX = /^09\d{9}$/;

const addressSchema = new Schema(
  {
    /** ۱۰-digit Iranian postal code. */
    postalCode: { type: String, required: true, trim: true, match: /^\d{10}$/ },
    /** Full address text, e.g. «فارس، لامرد، خیابان معلم، پلاک ۱۲». */
    address: { type: String, required: true, trim: true },
    city: { type: String, required: true, trim: true },
    receiverName: { type: String, required: true, trim: true },
    receiverPhone: { type: String, required: true, trim: true, match: IRANIAN_MOBILE_REGEX },
  },
  { _id: true },
);

const userSchema = new Schema(
  {
    mobileNumber: { type: String, required: true, trim: true, match: IRANIAN_MOBILE_REGEX },
    name: { type: String, required: true, trim: true },
    email: { type: String, default: null, trim: true, lowercase: true },
    role: { type: String, enum: ["user", "admin"], default: "user" },
    isBlocked: { type: Boolean, default: false },
    addresses: { type: [addressSchema], default: [] },
    /** Products the user has saved to their favorites. */
    favoriteProductIds: {
      type: [{ type: Schema.Types.ObjectId, ref: "Product" }],
      default: [],
    },
    /** Hashed one-time code for mobile OTP login; never expose to clients. */
    otpCode: { type: String, default: null, select: false },
    otpExpiresAt: { type: Date, default: null, select: false },
    otpAttempts: { type: Number, default: 0, select: false },
    otpResendAt: { type: Date, default: null, select: false },
    profileCompletedAt: { type: Date, default: null },
    /** Hashed password for the fallback login method; never expose to clients. */
    passwordHash: { type: String, default: null, select: false },
  },
  { timestamps: true },
);

userSchema.index({ mobileNumber: 1 }, { unique: true });

export type UserDocument = InferSchemaType<typeof userSchema> & {
  _id: Types.ObjectId;
};

const cachedUserModel = mongoose.models.User as Model<UserDocument> | undefined;

if (cachedUserModel && !cachedUserModel.schema.path("otpResendAt")) {
  // Refresh older schemas during development so OTP cooldown writes are retained.
  mongoose.deleteModel("User");
}

export const UserModel: Model<UserDocument> =
  (mongoose.models.User as Model<UserDocument> | undefined) ??
  mongoose.model<UserDocument>("User", userSchema);
