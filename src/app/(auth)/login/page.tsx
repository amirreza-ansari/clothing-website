import type { Metadata } from "next";
import { AuthShell } from "@/components/auth/AuthShell";
import { LoginForm } from "@/components/auth/LoginForm";
import { customerReturnPath } from "@/lib/account-validation";

export const metadata: Metadata = {
  title: "ورود | لپ ایران",
  description: "ورود به حساب کاربری فروشگاه لپ ایران.",
};

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string | string[] }> }) {
  const next = customerReturnPath((await searchParams).next);
  return (
    <AuthShell mode="login">
      <LoginForm next={next} />
    </AuthShell>
  );
}
