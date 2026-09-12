import type { Metadata } from "next";
import { AuthShell } from "@/components/auth/AuthShell";
import { SignupForm } from "@/components/auth/SignupForm";

export const metadata: Metadata = {
  title: "ثبت‌نام | لامرد لپ‌تاپ",
  description: "ساخت حساب کاربری جدید در فروشگاه لامرد لپ‌تاپ.",
};

export default function SignupPage() {
  return (
    <AuthShell mode="signup">
      <SignupForm />
    </AuthShell>
  );
}
