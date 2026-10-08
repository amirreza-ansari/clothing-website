import { pageMetadata, webpageSchema, breadcrumbSchema } from "@/lib/seo";
import JsonLd from "@/components/JsonLd";
import { getSiteContent } from "@/lib/site-content";
import type { Metadata } from "next";
import Link from "next/link";
import ContentPage from "@/components/content/ContentPage";

// Store content comes from MongoDB, which is only required at request time.
export const dynamic = "force-dynamic";

export const metadata: Metadata = pageMetadata({
  path: "/support",
  title: "تماس با ما و پشتیبانی | لپ ایران",
  description: "راه‌های تماس با لپ ایران و پاسخ پرسش‌های خرید، پرداخت، ارسال و گارانتی محصولات فروشگاه.",
});
export default async function SupportPage() {
  const content = await getSiteContent();
  const email = content.email || process.env.SUPPORT_EMAIL?.trim();
  const phone = content.phone || process.env.SUPPORT_PHONE?.trim();
  const validEmail =
    email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : null;
  const validPhone = phone && /^\+?[0-9]{8,15}$/.test(phone) ? phone : null;
  return (
    <ContentPage
      title="تماس با لپ ایران و پشتیبانی"
      description="پاسخ پرسش‌های متداول درباره انتخاب کالا، پرداخت و دریافت سفارش را اینجا بخوانید."
    >
      <JsonLd data={{ "@context": "https://schema.org", "@graph": [
        webpageSchema("/support", "تماس با لپ ایران و پشتیبانی", "راه‌های ارتباط با فروشگاه و پاسخ پرسش‌های خرید، پرداخت، ارسال و گارانتی.", "ContactPage"),
        breadcrumbSchema([{ label: "خانه", href: "/" }, { label: "تماس و پشتیبانی" }], "/support"),
      ] }} />
      <section aria-label="پرسش‌های متداول" className="max-w-4xl space-y-3">
        {content.faqs.map(({ question, answer }) => (
          <details
            key={question}
            className="rounded-2xl border border-border bg-card p-4 sm:p-5"
          >
            <summary className="cursor-pointer text-sm font-bold leading-7 sm:text-base sm:leading-8">
              {question}
            </summary>
            <p className="mt-3 text-sm leading-8 sm:text-base sm:leading-9 text-muted-foreground">{answer}</p>
          </details>
        ))}
      </section>
      <section className="mt-8 rounded-2xl border border-border bg-card p-6">
        <h2 className="text-xl font-bold">پیگیری و ارتباط</h2>
        <p className="mt-3 leading-8 text-muted-foreground">
          برای پیگیری، شناسه سفارش، تاریخ پرداخت و شرح موضوع را آماده کنید.
        </p>
        {validEmail || validPhone ? (
          <div className="mt-4 flex flex-wrap gap-6 text-primary">
            {validEmail && (
              <a href={`mailto:${validEmail}`}>
                <bdi>{validEmail}</bdi>
              </a>
            )}
            {validPhone && (
              <a href={`tel:${validPhone}`}>
                <bdi>{validPhone}</bdi>
              </a>
            )}
          </div>
        ) : (
          <p className="mt-3 text-sm leading-8 text-muted-foreground">
            راه ارتباط مستقیم در این صفحه هنوز اعلام نشده است. رسید سفارش و
            پرداخت خود را برای پیگیری نگه دارید.
          </p>
        )}
      </section>
      <div className="mt-8 flex gap-6 text-primary">
        <Link href="/blog">راهنماهای خرید</Link>
        <Link href="/cart">مشاهده سبد خرید</Link>
      </div>
    </ContentPage>
  );
}
