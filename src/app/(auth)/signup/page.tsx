import type { Metadata } from "next";
import { AuthShell } from "@/components/auth/AuthShell";
import { SignupForm } from "@/components/auth/SignupForm";
import { customerReturnPath } from "@/lib/account-validation";

export const metadata: Metadata = {
  title: "ثبت‌نام | لپ ایران",
  description: "ساخت حساب کاربری جدید در فروشگاه لپ ایران.",
};

export default async function SignupPage({ searchParams }: { searchParams: Promise<{ next?: string | string[] }> }) {
  const next = customerReturnPath((await searchParams).next);
  return (
    <AuthShell mode="signup">
      <SignupForm next={next} />
    </AuthShell>
  );
}
