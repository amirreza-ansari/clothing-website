import type { Metadata } from "next";
import { AccountHeading } from "@/components/account/AccountUI";
import ProfileForms from "@/components/account/ProfileForms";
import { requireAccountUser } from "@/lib/account";
import { UserModel } from "@/models/User";

export const metadata: Metadata = { title: "اطلاعات حساب | لپ ایران" };
export default async function ProfilePage() {
  const user = await requireAccountUser("/account/profile");
  const profile = await UserModel.findById(user._id).select("email").lean();
  return <><AccountHeading title="اطلاعات حساب" description="اطلاعات شخصی و رمز عبور حساب خود را مدیریت کنید." /><ProfileForms name={user.name} mobileNumber={user.mobileNumber} email={profile?.email ?? ""} /></>;
}
