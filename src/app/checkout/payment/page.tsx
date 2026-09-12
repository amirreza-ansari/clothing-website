import type { Metadata } from "next";
import PaymentPage from "@/components/checkout/PaymentPage";
import { getCurrentUser } from "@/lib/auth";

export const metadata: Metadata = {
  title: "پرداخت سفارش | لامرد لپ‌تاپ",
  description: "پرداخت امن سفارش لامرد لپ‌تاپ از طریق درگاه زرین‌پال.",
};

export default async function Page() {
  const user = await getCurrentUser();

  return <PaymentPage user={user} />;
}
