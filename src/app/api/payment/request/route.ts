import "server-only";
import { NextResponse } from "next/server";
import { createPendingOrder, type CreatePendingOrderInput } from "@/lib/checkout";
import { OrderModel } from "@/models/Order";
import {
  requestZarinPalPayment,
  ZarinPalGatewayError,
} from "@/lib/zarinpal";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type PaymentRequestBody = CreatePendingOrderInput;

function readRequestBody(value: unknown): PaymentRequestBody {
  if (!value || typeof value !== "object") {
    throw new Error("Invalid payment request.");
  }

  return value as PaymentRequestBody;
}

export async function POST(request: Request) {
  try {
    let body: PaymentRequestBody;

    try {
      body = readRequestBody(await request.json());
    } catch {
      return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
    }

    const order = await createPendingOrder(body);
    const origin = new URL(request.url).origin;
    const callbackUrl = `${origin}/api/payment/callback`;

    const payment = await requestZarinPalPayment({
      amount: order.totalAmount,
      callbackUrl,
      description: `پرداخت سفارش ${order._id.toString()} لامرد لپ‌تاپ`,
      mobile: order.address.receiverPhone,
      email: body.email?.trim() || undefined,
    });

    await OrderModel.updateOne(
      { _id: order._id },
      { $set: { zarinpalAuthority: payment.authority } },
    );

    return NextResponse.json({
      ok: true,
      orderId: order._id.toString(),
      authority: payment.authority,
      paymentUrl: payment.paymentUrl,
    });
  } catch (error) {
    console.error("Payment request failed:", error);

    if (error instanceof ZarinPalGatewayError) {
      return NextResponse.json(
        {
          error: error.message,
          gatewayCode: error.code,
        },
        { status: 502 },
      );
    }

    const message =
      error instanceof Error ? error.message : "Failed to create payment.";

    return NextResponse.json({ error: message }, { status: 500 });
  }
}
