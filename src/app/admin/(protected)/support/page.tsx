import type { Metadata } from "next";
import { PageHeading } from "@/components/admin/AdminUI";
import SupportCenter from "@/components/support/SupportCenter";
import { listSupportThreads } from "@/lib/support";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "پشتیبانی و پیام‌ها | مدیریت لپ ایران" };

export default async function AdminSupportPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const threads = await listSupportThreads({ type: "admin" });
  const params = await searchParams;
  const thread = typeof params.thread === "string" ? params.thread : undefined;
  return <><PageHeading title="پشتیبانی و پیام‌ها" description="با مشتریان گفت‌وگو کنید، سفارش مرتبط را ببینید، پیوست بفرستید و تیکت‌ها را مدیریت کنید." /><SupportCenter mode="admin" initialThreads={threads} initialThreadId={thread} /></>;
}
