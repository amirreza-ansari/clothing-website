export const dynamic = "force-dynamic";
import Navbar from "@/components/landing/Navbar";
import Footer from "@/components/landing/Footer";
import type { Metadata } from "next";
import ShippingPage from "@/components/checkout/ShippingPage";
import { getCurrentUser } from "@/lib/auth";

export const metadata: Metadata = {
  title: "اطلاعات ارسال | لامرد لپ‌تاپ",
  description: "انتخاب آدرس، شیوه و زمان ارسال سفارش لامرد لپ‌تاپ.",
};

export default async function Page() {
  const user = await getCurrentUser();

  return <ShippingPage user={user} navbar={<Navbar />} footer={<Footer />} />;
}
