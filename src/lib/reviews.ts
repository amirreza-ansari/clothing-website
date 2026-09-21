import "server-only";
import { Types } from "mongoose";
import { connectDB } from "@/lib/db";
import { AppError } from "@/lib/errors";
import { ReviewModel } from "@/models/Review";
import { ProductModel } from "@/models/Product";
import { UserModel } from "@/models/User";

export function validateReviewInput(input: { productId: unknown; rating: unknown; comment: unknown }) {
  if (typeof input.productId !== "string" || !Types.ObjectId.isValid(input.productId)) throw new AppError("محصول معتبر نیست.");
  if (typeof input.rating !== "number" || !Number.isInteger(input.rating) || input.rating < 1 || input.rating > 5) {
    throw new AppError("امتیاز باید عددی بین ۱ تا ۵ باشد.");
  }
  if (typeof input.comment !== "string" || input.comment.trim().length < 3 || input.comment.trim().length > 2000) {
    throw new AppError("متن دیدگاه باید بین ۳ تا ۲۰۰۰ کاراکتر باشد.");
  }
  return { productId: input.productId, rating: input.rating, comment: input.comment.trim() };
}

/** userId must come from the authenticated session, never form fields. */
export async function submitProductReview(userId: string | null, input: Parameters<typeof validateReviewInput>[0]) {
  if (!userId || !Types.ObjectId.isValid(userId)) throw new AppError("برای ثبت دیدگاه وارد حساب کاربری شوید.", 401);
  const values = validateReviewInput(input);
  await connectDB();
  if (!await UserModel.exists({ _id: userId, isBlocked: { $ne: true } })) throw new AppError("برای ثبت دیدگاه وارد حساب کاربری شوید.", 401);
  const product = await ProductModel.findById(values.productId).select("slug").lean();
  if (!product) throw new AppError("محصول یافت نشد.", 404);
  // Fail closed if the unique index cannot be created (autoIndex is disabled).
  await ReviewModel.createIndexes();
  try {
    await ReviewModel.create({ ...values, userId, isApproved: false, isRejected: false, isDeleted: false });
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === 11000) {
      throw new AppError("شما قبلاً برای این محصول دیدگاه ثبت کرده‌اید؛ هر کاربر فقط یک دیدگاه می‌تواند ثبت کند.", 409);
    }
    throw error;
  }
  return product.slug;
}

export async function moderateProductReview(id: string, operation: string) {
  if (!Types.ObjectId.isValid(id) || !["approve", "reject", "delete"].includes(operation)) throw new AppError("عملیات معتبر نیست.");
  const db = await connectDB();
  await db.connection.transaction(async (session) => {
    const review = await ReviewModel.findOne({ _id: id, isDeleted: { $ne: true } }).session(session);
    if (!review) throw new AppError("دیدگاه یافت نشد.", 404);
    // Serialize moderation for a product, including changes to different reviews,
    // so its denormalized rating cannot be overwritten with a stale average.
    await ProductModel.updateOne({ _id: review.productId }, { $inc: { __v: 1 } }, { session });
    review.isApproved = operation === "approve";
    review.isRejected = operation === "reject";
    review.isDeleted = operation === "delete";
    await review.save({ session });
    const [rating] = await ReviewModel.aggregate<{ average: number }>([
      { $match: { productId: review.productId, isApproved: true, isDeleted: { $ne: true } } },
      { $group: { _id: null, average: { $avg: "$rating" } } },
    ]).session(session);
    await ProductModel.updateOne({ _id: review.productId }, { $set: { rating: Math.round((rating?.average ?? 0) * 10) / 10 } }, { session });
  });
}
