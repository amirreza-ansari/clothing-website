import "server-only";

import { connectDB } from "@/lib/db";
import { AppError } from "@/lib/errors";
import { aggregateQuantities } from "@/lib/payment-lifecycle";
import { OrderModel } from "@/models/Order";
import { ProductModel } from "@/models/Product";
import { SmsNotificationModel } from "@/models/SmsNotification";

/** Explicit maintenance for counters left behind by older order deletions. */
export async function clearOrphanedProductReservation(id: string) {
  const db = await connectDB();
  return db.connection.transaction(async (session) => {
    const product = await ProductModel.findById(id).session(session);
    if (!product) throw new AppError("محصول یافت نشد.", 404);
    const reservation = await OrderModel.exists({
      "items.productId": String(product._id),
      reservationStatus: { $in: ["held", "manual"] },
    }).session(session);
    if (reservation) throw new AppError("این محصول همچنان به یک سفارش رزروشده وابسته است.", 409);
    const previousReservedStock = product.reservedStock ?? 0;
    if (previousReservedStock > 0) {
      await ProductModel.updateOne({ _id: product._id }, { $set: { reservedStock: 0 } }, { session, timestamps: false });
    }
    return { productId: String(product._id), previousReservedStock, reservedStock: 0 };
  });
}

/** Check order ownership and delete in the same transaction as the product write.
 * A concurrent checkout also writes this product, forcing one transaction to retry.
 */
export async function deleteAdminProduct(id: string) {
  const db = await connectDB();
  return db.connection.transaction(async (session) => {
    const product = await ProductModel.findById(id).session(session);
    if (!product) return; // A retry after a successful deletion is also successful.
    const reservation = await OrderModel.exists({
      "items.productId": String(product._id),
      reservationStatus: { $in: ["held", "manual"] },
    }).session(session);
    if (reservation) {
      throw new AppError("این محصول در یک سفارش رزرو شده یا نیازمند بررسی است. ابتدا سفارش مربوط را در بخش سفارش‌ها بررسی کنید.", 409);
    }
    // A legacy order deletion could leave reservedStock behind. With no owning
    // order it must not permanently prevent deletion of this product.
    await ProductModel.deleteOne({ _id: product._id }, { session });
  });
}

export async function deleteAdminOrder(id: string) {
  const db = await connectDB();
  return db.connection.transaction(async (session) => {
    const order = await OrderModel.findById(id).session(session);
    if (!order) throw new AppError("سفارش پیدا نشد یا قبلاً حذف شده است.", 404);
    if (order.reservationStatus === "manual") {
      throw new AppError("موجودی این سفارش نیازمند بررسی است؛ پیش از حذف، وضعیت رزرو آن را مشخص کنید.", 409);
    }
    if (order.reservationStatus === "held") {
      for (const [productId, qty] of aggregateQuantities(order.items)) {
        const result = await ProductModel.updateOne(
          { _id: productId, reservedStock: { $gte: qty } },
          { $inc: { reservedStock: -qty } },
          { session },
        );
        if (result.modifiedCount !== 1) {
          throw new AppError("موجودی رزروشده سفارش ناسازگار است؛ سفارش حذف نشد و نیاز به بررسی دارد.", 409);
        }
      }
    }
    await OrderModel.deleteOne({ _id: order._id }, { session });
    await SmsNotificationModel.deleteMany({ orderId: id }, { session });
  });
}
