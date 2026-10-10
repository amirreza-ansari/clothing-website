import type { Metadata } from "next";
import { PageHeading } from "@/components/admin/AdminUI";
import SupportCenter from "@/components/support/SupportCenter";
import { listSupportThreads } from "@/lib/support";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "پشتیبانی و پیام‌ها | مدیریت لپ ایران" };

export default async function AdminSupportPage() {
  const threads = await listSupportThreads({ type: "admin" });
  return <><PageHeading title="پشتیبانی و پیام‌ها" description="با مشتریان گفت‌وگو کنید، سفارش مرتبط را ببینید، پیوست بفرستید و تیکت‌ها را مدیریت کنید." /><SupportCenter mode="admin" initialThreads={threads} /></>;
}
