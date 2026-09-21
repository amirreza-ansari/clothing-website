import Link from "next/link";
import { Button } from "@/components/ui/button";
export default function NotFound() {
  return <div className="rounded-2xl border border-border bg-card p-8 text-center"><h1 className="text-xl font-black">سفارش پیدا نشد</h1><p className="my-4 text-sm leading-7 text-muted-foreground">این سفارش در حساب شما موجود نیست.</p><Button asChild><Link href="/account/orders">بازگشت به سفارش‌ها</Link></Button></div>;
}
