import type { Metadata } from "next";
import { customerReturnPath } from "@/lib/account-validation";
import { redirect } from "next/navigation";

export const metadata: Metadata = {
  title: "ثبت‌نام | لپ ایران",
  description: "ساخت حساب کاربری جدید در فروشگاه لپ ایران.",
};

export default async function SignupPage({ searchParams }: { searchParams: Promise<{ next?: string | string[] }> }) {
  const next = customerReturnPath((await searchParams).next);
  redirect(next === "/" ? "/login" : `/login?next=${encodeURIComponent(next)}`);
}
