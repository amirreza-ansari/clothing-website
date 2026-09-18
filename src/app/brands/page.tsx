import type { Metadata } from "next";
import Link from "next/link";
import ContentPage from "@/components/content/ContentPage";
import { PRODUCT_BRANDS } from "@/types/product";

export const metadata: Metadata = { title: "برندها | لامرد لپ‌تاپ", description: "مرور برندهای لپ‌تاپ و مشاهده محصولات هر برند در فروشگاه." };
const names: Record<string, string> = { ASUS: "ایسوس", Lenovo: "لنوو", HP: "اچ‌پی", Dell: "دل", Acer: "ایسر", MSI: "ام‌اس‌آی", Apple: "اپل", Microsoft: "مایکروسافت", Samsung: "سامسونگ", Huawei: "هواوی", Gigabyte: "گیگابایت", Razer: "ریزر" };
export default function BrandsPage() {
  return <ContentPage title="برندهای لپ‌تاپ" description="برند موردنظر خود را انتخاب کنید تا محصولات، قیمت‌ها و موجودی آن را ببینید. ممکن است برخی برندها در حال حاضر محصول موجود نداشته باشند.">
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{PRODUCT_BRANDS.map(brand => <Link key={brand} href={`/products?brands=${encodeURIComponent(brand.toLowerCase())}`} className="rounded-2xl border border-border bg-card p-6 transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-primary">
      <h2 className="text-xl font-bold">{names[brand]}</h2><p className="mt-3 text-sm text-primary">مشاهده محصولات</p>
    </Link>)}</div>
    <p className="mt-8 text-sm leading-8 text-muted-foreground">برای مقایسه مدل‌ها، مشخصات پردازنده، حافظه، نمایشگر و گارانتی هر محصول را بررسی کنید. نام برند به‌تنهایی معیار انتخاب نیست.</p>
  </ContentPage>;
}
