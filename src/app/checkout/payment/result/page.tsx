import type { Metadata } from "next";
import PaymentResultPage from "@/components/checkout/PaymentResultPage";

export const metadata: Metadata = {
  title: "نتیجه پرداخت | لامرد لپ‌تاپ",
  description: "نتیجه تراکنش پرداخت سفارش لامرد لپ‌تاپ.",
};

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

  return (
    <PaymentResultPage
      status={query.status ?? "failed"}
      orderId={query.orderId}
      refId={query.refId}
      message={query.message}
    />
  );
}
