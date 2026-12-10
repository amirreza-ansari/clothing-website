import "server-only";
import { connectDB } from "@/lib/db";
import { ProductModel } from "@/models/Product";
import { ReviewModel } from "@/models/Review";
import { availableStockExpression } from "@/lib/payment-lifecycle";

export async function stockedBrands() {
  await connectDB();
  return new Set((await ProductModel.distinct("brand", { $expr: { $gt: [availableStockExpression, 0] } })).map(name => name.trim().toLowerCase()));
}

export async function purchaseReviews() {
  await connectDB();
  return ReviewModel.aggregate<{ comment: string; rating: number; createdAt: Date; name: string; slug: string }>([
    { $match: { isApproved: true, isRejected: { $ne: true }, isDeleted: { $ne: true } } },
    { $sort: { createdAt: -1 } },
    { $lookup: { from: "orders", localField: "userId", foreignField: "userId", let: { product: { $toString: "$productId" } }, pipeline: [
      { $match: { paymentStatus: "paid", status: { $ne: "canceled" }, $expr: { $in: ["$$product", "$items.productId"] } } }, { $limit: 1 }, { $project: { _id: 1 } },
    ], as: "purchase" } },
    { $match: { "purchase.0": { $exists: true } } },
    { $lookup: { from: "products", localField: "productId", foreignField: "_id", as: "product" } },
    { $unwind: "$product" }, { $limit: 3 },
    { $project: { name: "$product.name", slug: "$product.slug", rating: 1, comment: 1, createdAt: 1 } },
  ]);
}
