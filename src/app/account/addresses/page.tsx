import type { Metadata } from "next";
import { AccountHeading } from "@/components/account/AccountUI";
import AddressStep from "@/components/checkout/AddressStep";
import { requireAccountUser } from "@/lib/account";

export const metadata: Metadata = { title: "آدرس‌های من | لپ ایران" };
export default async function AddressesPage() {
  const user = await requireAccountUser("/account/addresses");
  return <><AccountHeading title="آدرس‌های من" description="آدرس‌های خود را اضافه یا ویرایش کنید تا در خرید بعدی آماده باشند." /><AddressStep user={user} initialAddresses={user.addresses} mode="manage" /></>;
}
