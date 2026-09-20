export const dynamic = "force-dynamic";
import Navbar from "@/components/landing/Navbar";
import Footer from "@/components/landing/Footer";
import type { Metadata } from "next";
import PaymentPage from "@/components/checkout/PaymentPage";
import { getCurrentUser } from "@/lib/auth";

export const metadata: Metadata = {
  title: "پرداخت سفارش | لامرد لپ‌تاپ",
  description: "پرداخت امن سفارش لامرد لپ‌تاپ از طریق درگاه زرین‌پال.",
};

export default async function Page() {
  const user = await getCurrentUser();

  return <PaymentPage user={user} navbar={<Navbar />} footer={<Footer />} />;
}
