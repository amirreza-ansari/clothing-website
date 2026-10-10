import type { Metadata } from "next";
import { AccountHeading } from "@/components/account/AccountUI";
import SupportCenter from "@/components/support/SupportCenter";
import { requireAccountUser } from "@/lib/account";
import { getCustomerOrderOptions, listSupportThreads } from "@/lib/support";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "پشتیبانی و تیکت‌ها | لپ ایران" };

export default async function AccountSupportPage() {
  const user = await requireAccountUser("/account/support");
  const [threads, orders] = await Promise.all([listSupportThreads({ type: "user", userId: user._id }), getCustomerOrderOptions(user._id)]);
  return <><AccountHeading title="پشتیبانی و تیکت‌ها" description="پرسش‌ها، پیگیری سفارش و درخواست‌های خود را در یک گفت‌وگوی امن دنبال کنید." /><SupportCenter mode="customer" initialThreads={threads} initialOrders={orders} /></>;
}
