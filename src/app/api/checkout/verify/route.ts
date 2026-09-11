import "server-only";
import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { OrderModel } from "@/models/Order";
import { markOrderPaidAfterZarinPal } from "@/lib/checkout";
import { verifyZarinPalPayment } from "@/lib/zarinpal";

export const dynamic = "force-dynamic";

type VerifyRequestBody = {
  orderId?: string;
  authority?: string;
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

    if (!order.zarinpalAuthority) {
      return NextResponse.json(
        { error: "This order has no active ZarinPal authority." },
        { status: 400 },
      );
    }

    const verification = await verifyZarinPalPayment({
      amount: order.totalAmount,
      authority: order.zarinpalAuthority,
    });

    if (!verification.ok) {
      return NextResponse.json(
        {
          ok: false,
          gatewayCode: verification.code,
          message: verification.message,
        },
        { status: 402 },
      );
    }

    const paid = await markOrderPaidAfterZarinPal({
      orderId: order._id.toString(),
      authority: order.zarinpalAuthority,
      refId: verification.refId,
    });

    return NextResponse.json({
      ok: true,
      alreadyPaid: paid.alreadyPaid,
      orderId: paid.orderId,
      paymentStatus: "paid",
      shippingPaymentStatus: paid.shippingPaymentStatus,
      trackingCode: paid.trackingCode,
      tipaxOrderId: paid.tipaxOrderId,
      needsManualTipaxBooking: paid.needsManualTipaxBooking,
      refId: verification.refId,
    });
  } catch (error) {
    console.error("Checkout verification error:", error);
    return NextResponse.json({ error: "Failed to verify payment" }, { status: 500 });
  }
}
