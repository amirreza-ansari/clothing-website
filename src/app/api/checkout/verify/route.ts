import { apiError } from "@/lib/api-error";
import "server-only";
import { Types } from "mongoose";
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
      return NextResponse.json({ error: "اطلاعات ارسالی معتبر نیست." }, { status: 400 });
    }

    if (!body || typeof body !== "object" ||
      (body.orderId !== undefined && typeof body.orderId !== "string") ||
      (body.authority !== undefined && typeof body.authority !== "string")) {
      return NextResponse.json({ error: "اطلاعات پرداخت نامعتبر است." }, { status: 400 });
    }
    const orderId = body.orderId?.trim();
    const authority = body.authority?.trim();

    if (!orderId && !authority) {
      return NextResponse.json(
        { error: "شناسه سفارش یا شناسه پرداخت الزامی است." },
        { status: 400 },
      );
    }

    if (orderId && !Types.ObjectId.isValid(orderId)) {
      return NextResponse.json({ error: "شناسه سفارش نامعتبر است." }, { status: 400 });
    }
    await connectDB();

    const order = orderId
      ? await OrderModel.findById(orderId)
      : await OrderModel.findOne({ zarinpalAuthority: authority });

    if (!order) {
      return NextResponse.json({ error: "سفارش یافت نشد." }, { status: 404 });
    }

    if (authority && authority !== order.zarinpalAuthority) {
      return NextResponse.json({ error: "شناسه پرداخت با سفارش مطابقت ندارد." }, { status: 400 });
    }
    if (order.paymentStatus === "paid" && order.zarinpalRefId) {
      return NextResponse.json({ ok: true, alreadyPaid: true, orderId: order.id, paymentStatus: "paid", refId: order.zarinpalRefId });
    }
    if (!order.zarinpalAuthority) {
      return NextResponse.json(
        { error: "سفارش شناسه پرداخت فعال ندارد." },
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
    return apiError(error, "Checkout verification error:");
  }
}
