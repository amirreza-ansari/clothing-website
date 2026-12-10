import Link from "next/link";
import Navbar from "@/components/landing/Navbar";
import Footer from "@/components/landing/Footer";
import LaptopStudio from "@/components/landing/LaptopStudio";
import { availableLaptops } from "@/lib/catalog/laptops";
import { pageMetadata } from "@/lib/seo";
export const dynamic = "force-dynamic";
export const metadata = pageMetadata({ title: "لپ‌تاپ مناسب من | لپ ایران", description: "با توجه به کاربرد و بودجه، لپ‌تاپ‌های موجود را پیدا کنید و مشخصات مدل‌ها را کنار هم ببینید.", path: "/laptop-finder" });

export default async function FinderPage({ searchParams }: PageProps<"/laptop-finder">) {
  const [items, params] = await Promise.all([availableLaptops(), searchParams]);
  return <><Navbar /><main className="shop-shell studio-page">
    <Link className="shop-text-link" href="/">بازگشت به لپ ایران</Link>
    <span className="shop-kicker">ابزار انتخاب لپ ایران</span><h1>لپ‌تاپ مناسب من</h1>
    <p>بگویید برای چه کاری لپ‌تاپ می‌خواهید و چقدر بودجه دارید. دلیل هر پیشنهاد را ببینید و مدل‌های دلخواهتان را کنار هم مقایسه کنید.</p>
    {items.length ? <LaptopStudio key={String(params.mode)} items={items} compare={params.mode === "compare"} /> :
    <div className="shop-panel">اکنون لپ‌تاپ موجودی برای این راهنما ثبت نشده است. <Link className="shop-text-link" href="/products">مشاهده محصولات</Link></div>}
  </main><Footer /></>;
}
