import Link from "next/link";
import { PackageSearch } from "lucide-react";
import Footer from "@/components/landing/Footer";

export default function NotFound() {
  return (
    <>
      <main className="mx-auto flex min-h-[70vh] max-w-xl flex-col items-center justify-center gap-5 px-4 text-center">
        <PackageSearch className="size-16 text-primary" />
        <h1 className="text-2xl font-black">صفحه موردنظر پیدا نشد</h1>
        <p className="text-sm leading-7 text-muted-foreground">ممکن است محصول حذف شده باشد یا نشانی صفحه تغییر کرده باشد.</p>
        <Link href="/" className="rounded-xl bg-primary px-6 py-3 font-bold text-primary-foreground">بازگشت به فروشگاه</Link>
      </main>
      <Footer />
    </>
  );
}
