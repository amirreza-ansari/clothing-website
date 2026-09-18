import type { Metadata } from "next";
import PaymentResultPage from "@/components/checkout/PaymentResultPage";
import { getOrderPaymentResult } from "@/lib/checkout";

export const metadata: Metadata = {
  title: "نتیجه پرداخت | لامرد لپ‌تاپ",
  description: "نتیجه تراکنش پرداخت سفارش لامرد لپ‌تاپ.",
};

// The payment state is read per request; it must never be cached or prerendered.
export const dynamic = "force-dynamic";

type ResultPageProps = {
  searchParams: Promise<{
    status?: string;
    orderId?: string;
    refId?: string;
    message?: string;
  }>;
};

export default async function Page({ searchParams }: ResultPageProps) {
  const query = await searchParams;
  const result = await getOrderPaymentResult(query.orderId);

  // The gateway message only refines the *reason* of a failure that the
  // database already confirmed; it can never turn a failure into a success.
  const failureMessage = result.isPaid
    ? undefined
    : query.message?.trim() || result.message || undefined;

  return (
    <PaymentResultPage
      isSuccess={result.isPaid}
      orderId={result.orderId ?? undefined}
      refId={result.refId ?? undefined}
      message={result.isPaid ? result.message ?? undefined : failureMessage}
    />
  );
}
