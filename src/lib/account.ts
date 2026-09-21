import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { OrderModel } from "@/models/Order";
import type { CustomerOrderFilter } from "@/lib/account-validation";

export const requireAccountUser = cache(async (returnTo = "/account") => {
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(returnTo)}`);
  return user;
});

export function customerOrderScope(userId: string, status: CustomerOrderFilter = "all") {
  const filters = {
    all: {},
    active: { paymentStatus: "paid", status: { $in: ["processing", "shipped"] } },
    delivered: { status: "delivered" },
    unpaid: { paymentStatus: { $in: ["pending", "failed"] }, status: { $ne: "canceled" } },
    canceled: { status: "canceled" },
  } as const;
  return { userId, ...filters[status] };
}

export const CUSTOMER_ORDER_FIELDS = "items shippingMethod shippingCost totalAmount deliveryDate deliverySlot address discountCode discountAmount paymentStatus zarinpalRefId shippingPaymentStatus trackingCode status paymentReviewRequired createdAt";

export async function getCustomerOrders(query: { status: CustomerOrderFilter; page: number }) {
  const user = await requireAccountUser("/account/orders");
  const filter = customerOrderScope(user._id, query.status);
  const total = await OrderModel.countDocuments(filter);
  const pages = Math.max(1, Math.ceil(total / 10));
  const page = Math.min(query.page, pages);
  const orders = await OrderModel.find(filter).select(CUSTOMER_ORDER_FIELDS).sort({ createdAt: -1, _id: -1 }).skip((page - 1) * 10).limit(10).lean();
  return { orders, total, pages, page };
}

export async function getCustomerOrder(orderId: string) {
  const user = await requireAccountUser(`/account/orders/${orderId}`);
  if (!/^[a-f0-9]{24}$/i.test(orderId)) return null;
  return OrderModel.findOne({ _id: orderId, userId: user._id }).select(CUSTOMER_ORDER_FIELDS).lean();
}
