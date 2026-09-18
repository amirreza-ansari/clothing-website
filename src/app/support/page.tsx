import type { Metadata } from "next";
import Link from "next/link";
import ContentPage from "@/components/content/ContentPage";
import { PACKAGING_FEE } from "@/lib/checkout-config";
import { formatToman } from "@/lib/format";

export const metadata: Metadata = { title: "پشتیبانی و پرسش‌های متداول | لامرد لپ‌تاپ", description: "پاسخ پرسش‌های خرید، پرداخت، ارسال و گارانتی." };
const questions = [
  ["چطور محصول مناسب را پیدا کنم؟", "در بخش محصولات از فیلتر برند، قیمت و مشخصات استفاده کنید. مشخصات و گارانتی مدل دقیق را پیش از خرید در صفحه محصول بخوانید."],
  ["پرداخت چه زمانی تأیید می‌شود؟", "پس از بازگشت از زرین‌پال، فروشگاه وضعیت تراکنش را بررسی می‌کند. صفحه نتیجه باید تأیید پرداخت و کد پیگیری را نمایش دهد. شناسه سفارش و کد پیگیری را نگه دارید."],
  ["وجه کسر شده اما تأیید پرداخت نمی‌بینم؛ چه کنم؟", "بلافاصله پرداخت را تکرار نکنید. صفحه نتیجه همان سفارش را دوباره باز کنید تا وضعیت ذخیره‌شده بررسی شود. برای پیگیری، زمان پرداخت، شناسه سفارش و رسید بانک را آماده کنید. رمز، کد یک‌بارمصرف و شماره کامل کارت را در اختیار دیگران قرار ندهید."],
  ["هزینه ارسال چگونه محاسبه می‌شود؟", `هزینه بسته‌بندی هنگام ثبت سفارش ${formatToman(PACKAGING_FEE)} است. در ارسال تیپاکس، کرایه حمل به‌صورت پس‌کرایه هنگام تحویل پرداخت می‌شود. جزئیات روش انتخاب‌شده و مبلغ نهایی را در مرحله پرداخت بررسی کنید.`],
  ["چرا کالا پس از مدتی در سبد خرید ناموجود می‌شود؟", "افزودن کالا به سبد به‌تنهایی موجودی را رزرو نمی‌کند. هنگام شروع پرداخت، موجودی دوباره بررسی و برای مدت محدود رزرو می‌شود؛ قیمت و موجودی نهایی ممکن است تغییر کرده باشد."],
  ["شرایط گارانتی را کجا ببینم؟", "شرح گارانتی در صفحه هر محصول درج می‌شود و ممکن است بین کالاها متفاوت باشد. پیش از پرداخت، نام شرکت ارائه‌دهنده و شرایط پوشش همان محصول را بررسی کنید."],
];
export default function SupportPage() {
  const email = process.env.SUPPORT_EMAIL?.trim();
  const phone = process.env.SUPPORT_PHONE?.trim();
  const validEmail = email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : null;
  const validPhone = phone && /^\+?[0-9]{8,15}$/.test(phone) ? phone : null;
  return <ContentPage title="پشتیبانی و راهنمای خرید" description="پاسخ پرسش‌های متداول درباره انتخاب کالا، پرداخت و دریافت سفارش را اینجا بخوانید.">
    <section aria-label="پرسش‌های متداول" className="max-w-4xl space-y-3">{questions.map(([question, answer]) => <details key={question} className="rounded-2xl border border-border bg-card p-5">
      <summary className="cursor-pointer font-bold leading-8">{question}</summary><p className="mt-3 leading-9 text-muted-foreground">{answer}</p>
    </details>)}</section>
    <section className="mt-8 rounded-2xl border border-border bg-card p-6"><h2 className="text-xl font-bold">پیگیری و ارتباط</h2>
      <p className="mt-3 leading-8 text-muted-foreground">برای پیگیری، شناسه سفارش، تاریخ پرداخت و شرح موضوع را آماده کنید.</p>
      {validEmail || validPhone ? <div className="mt-4 flex flex-wrap gap-6 text-primary">{validEmail && <a href={`mailto:${validEmail}`}><bdi>{validEmail}</bdi></a>}{validPhone && <a href={`tel:${validPhone}`}><bdi>{validPhone}</bdi></a>}</div> : <p className="mt-3 text-sm leading-8 text-muted-foreground">راه ارتباط مستقیم در این صفحه هنوز اعلام نشده است. رسید سفارش و پرداخت خود را برای پیگیری نگه دارید.</p>}
    </section>
    <div className="mt-8 flex gap-6 text-primary"><Link href="/blog">راهنماهای خرید</Link><Link href="/cart">مشاهده سبد خرید</Link></div>
  </ContentPage>;
}
