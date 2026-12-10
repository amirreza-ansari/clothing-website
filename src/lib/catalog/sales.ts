import "server-only";
import { cache } from "react";
import { Types } from "mongoose";
import { OrderModel } from "@/models/Order";
import { connectDB } from "@/lib/db";

export const soldProductIds = cache(async () => {
  await connectDB();
  const rows = await OrderModel.aggregate<{ _id: string }>([
    { $match: { paymentStatus: "paid", status: { $ne: "canceled" } } },
    { $unwind: "$items" },
    { $group: { _id: "$items.productId", units: { $sum: "$items.qty" } } },
    { $sort: { units: -1, _id: 1 } },
  ]);
  return rows.filter(row => Types.ObjectId.isValid(row._id)).map(row => new Types.ObjectId(row._id));
});
