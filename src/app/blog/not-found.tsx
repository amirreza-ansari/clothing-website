import Link from "next/link";
import { BookOpen } from "lucide-react";
import Navbar from "@/components/landing/Navbar";
import Footer from "@/components/landing/Footer";
export default function BlogNotFound() {
  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="mx-auto flex min-h-[60vh] max-w-xl flex-col items-center justify-center gap-5 px-5 text-center">
        <BookOpen className="size-14 text-primary" />
        <h1 className="text-2xl font-black">مقاله موردنظر پیدا نشد</h1>
        <p className="text-sm leading-8 text-muted-foreground">
          این مقاله در دسترس نیست. می‌توانید راهنماها و نوشته‌های دیگر را در
          وبلاگ بخوانید.
        </p>
        <Link href="/blog" className="admin-button">
          بازگشت به وبلاگ
        </Link>
      </main>
      <Footer />
    </div>
  );
}
