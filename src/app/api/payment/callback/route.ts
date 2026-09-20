import { siteOrigin } from "@/lib/site-origin";
import "server-only";
import { NextResponse, type NextRequest } from "next/server";
import { connectDB } from "@/lib/db";
import { OrderModel } from "@/models/Order";
import { markOrderPaidAfterZarinPal } from "@/lib/checkout";
import { verifyZarinPalPayment } from "@/lib/zarinpal";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function resultUrl(
  request: NextRequest,
  params: Record<string, string>,
): string {
  const url = new URL("/checkout/payment/result", process.env.APP_BASE_URL ? siteOrigin() : request.url);

  for (const [key, value] of Object.entries(params)) {
    if (value) {
      url.searchParams.set(key, value);
    }
  }

  return url.toString();
}

export async function GET(request: NextRequest) {
  const origin = process.env.APP_BASE_URL ? siteOrigin() : new URL(request.url).origin;
  const authority = request.nextUrl.searchParams.get("Authority")?.trim() ?? "";
  const gatewayStatus = request.nextUrl.searchParams.get("Status") ?? "";

  try {
    await connectDB();

    const order = authority
      ? await OrderModel.findOne({ zarinpalAuthority: authority })
      : null;

    if (!order) {
      return NextResponse.redirect(
        resultUrl(request, {
          status: "failed",
          message: "سفارش مرتبط با این تراکنش پیدا نشد.",
        }),
      );
    }

    const orderId = order._id.toString();

    if (order.paymentStatus === "paid" && order.zarinpalRefId) {
      return NextResponse.redirect(resultUrl(request, { orderId }));
    }

    if (gatewayStatus !== "OK") {
      await OrderModel.updateOne(
        { _id: order._id, paymentStatus: { $ne: "paid" } },
        { $set: { paymentStatus: "failed" } },
      );

      return NextResponse.redirect(
        resultUrl(request, {
          status: "failed",
          orderId,
          message: "پرداخت توسط کاربر لغو شد یا با خطا مواجه شد.",
        }),
      );
    }

    const verification = await verifyZarinPalPayment({
      amount: order.totalAmount,
      authority,
    });

    if (!verification.ok) {
      await OrderModel.updateOne(
        { _id: order._id, paymentStatus: { $ne: "paid" } },
        { $set: { paymentStatus: "failed" } },
      );

      return NextResponse.redirect(
        resultUrl(request, {
          status: "failed",
          orderId,
          message: verification.message,
        }),
      );
    }

    await markOrderPaidAfterZarinPal({
      orderId,
      authority,
      refId: verification.refId,
    });

    return NextResponse.redirect(
      resultUrl(request, {
        status: "success",
        orderId,
        refId: verification.refId ?? "",
      }),
    );
  } catch (error) {
    console.error("Payment callback verification failed:", error);

    return NextResponse.redirect(
      `${origin}/checkout/payment/result?status=failed&message=${encodeURIComponent(
        "بررسی تراکنش پرداخت با خطا مواجه شد. لطفا دوباره تلاش کنید.",
      )}`,
    );
  }
}
