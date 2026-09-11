import "server-only";
import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { OrderModel } from "@/models/Order";
import { registerPostpaidTipaxOrder } from "@/lib/services/tipax";

export const dynamic = "force-dynamic";

type VerifyRequestBody = {
  orderId?: string;
  authority?: string;
  refId?: string;
};

export async function POST(request: Request) {
  try {
    let body: VerifyRequestBody;

    try {
      body = (await request.json()) as VerifyRequestBody;
    } catch {
      return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
    }

    const orderId = body.orderId?.trim();
    const authority = body.authority?.trim();

    if (!orderId && !authority) {
      return NextResponse.json(
        { error: "orderId or authority is required" },
        { status: 400 },
      );
    }

    await connectDB();

    const order = orderId
      ? await OrderModel.findById(orderId)
      : await OrderModel.findOne({ zarinpalAuthority: authority });

    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    if (order.paymentStatus === "paid") {
      return NextResponse.json({
        ok: true,
        alreadyPaid: true,
        orderId: order._id.toString(),
        shippingPaymentStatus: order.shippingPaymentStatus,
        trackingCode: order.trackingCode,
        tipaxOrderId: order.tipaxOrderId,
      });
    }

    const update: Record<string, unknown> = {
      paymentStatus: "paid",
    };

    if (body.refId?.trim()) update.zarinpalRefId = body.refId.trim();
    if (authority && !order.zarinpalAuthority) update.zarinpalAuthority = authority;

    if (order.shippingMethod === "tipax") {
      try {
        const tipaxResult = await registerPostpaidTipaxOrder({
          orderId: order._id.toString(),
          receiverName: order.address.receiverName,
          receiverPhone: order.address.receiverPhone,
          address: order.address.address,
          postalCode: order.address.postalCode,
          city: order.address.city,
          items: order.items.map((item) => ({
            name: item.name,
            qty: item.qty,
          })),
        });

        update.tipaxOrderId = tipaxResult.tipaxOrderId;
        update.trackingCode = tipaxResult.trackingCode;
        update.shippingPaymentStatus = "POST_PAID_ON_DELIVERY";
      } catch (error) {
        console.error("Tipax order booking failed after payment", {
          orderId: order._id.toString(),
          error,
        });
        update.shippingPaymentStatus = "NEEDS_MANUAL_TIPAX_BOOKING";
      }
    }

    await OrderModel.updateOne({ _id: order._id }, { $set: update });

    return NextResponse.json({
      ok: true,
      orderId: order._id.toString(),
      paymentStatus: "paid",
      shippingPaymentStatus: update.shippingPaymentStatus ?? order.shippingPaymentStatus ?? null,
      trackingCode: update.trackingCode ?? order.trackingCode ?? null,
      tipaxOrderId: update.tipaxOrderId ?? order.tipaxOrderId ?? null,
      needsManualTipaxBooking: update.shippingPaymentStatus === "NEEDS_MANUAL_TIPAX_BOOKING",
    });
  } catch (error) {
    console.error("Checkout verification error:", error);
    return NextResponse.json({ error: "Failed to verify payment" }, { status: 500 });
  }
}
