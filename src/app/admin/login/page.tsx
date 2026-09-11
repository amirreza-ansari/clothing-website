import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { isAdminRequest } from "@/lib/admin-auth";
import { LoginForm } from "@/components/admin/LoginForm";

export const metadata: Metadata = {
  title: "ورود مدیر | لامرد لپ‌تاپ",
  description: "ورود به پنل مدیریت فروشگاه لامرد لپ‌تاپ.",
};

export const dynamic = "force-dynamic";

export default async function AdminLoginPage() {
  if (await isAdminRequest()) {
    redirect("/admin/products");
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-border bg-card p-6 shadow-card sm:p-8">
        <div className="text-center">
          <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-primary text-xl font-black text-primary-foreground">
            LL
          </div>
          <h1 className="mt-5 text-xl font-black text-foreground">پنل مدیریت لامرد لپ‌تاپ</h1>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">
            برای مدیریت محصولات و قیمت‌گذاری پویا وارد شوید.
          </p>
        </div>

        <LoginForm />
      </div>
    </main>
  );
}
