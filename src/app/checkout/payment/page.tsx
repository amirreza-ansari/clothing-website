import type { Metadata } from "next";
import PaymentPage from "@/components/checkout/PaymentPage";

export const metadata: Metadata = {
  title: "پرداخت سفارش | لامرد لپ‌تاپ",
  description: "پرداخت امن سفارش لامرد لپ‌تاپ از طریق درگاه زرین‌پال.",
};

export default function Page() {
  return <PaymentPage />;
}
