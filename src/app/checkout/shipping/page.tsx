import type { Metadata } from "next";
import ShippingPage from "@/components/checkout/ShippingPage";
import { getCurrentUser } from "@/lib/auth";

export const metadata: Metadata = {
  title: "شیوه و زمان ارسال | لامرد لپ‌تاپ",
  description: "انتخاب شیوه و زمان ارسال سفارش لامرد لپ‌تاپ.",
};

export default async function Page() {
  const user = await getCurrentUser();

  return <ShippingPage user={user} />;
}
