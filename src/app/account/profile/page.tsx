import type { Metadata } from "next";
import { AccountHeading } from "@/components/account/AccountUI";
import ProfileForms from "@/components/account/ProfileForms";
import { requireAccountUser } from "@/lib/account";
import { UserModel } from "@/models/User";

export const metadata: Metadata = { title: "اطلاعات حساب | لپ ایران" };
export default async function ProfilePage({ searchParams }: { searchParams: Promise<{ setup?: string }> }) {
  const user = await requireAccountUser("/account/profile");
  const profile = await UserModel.findById(user._id).select("email").lean();
  const setup = (await searchParams).setup === "1";
  return <><AccountHeading title="اطلاعات حساب" description={setup ? "برای تکمیل حساب، نام و نام خانوادگی خود را ثبت کنید." : "اطلاعات شخصی حساب خود را مدیریت کنید."} />{setup && <p role="status" className="mb-5 rounded-xl bg-primary/10 p-4 text-sm leading-7 text-primary">ورود شما موفق بود. لطفاً نام خود را تکمیل کنید.</p>}<ProfileForms name={user.name === "کاربر جدید" ? "" : user.name} mobileNumber={user.mobileNumber} email={profile?.email ?? ""} /></>;
}
