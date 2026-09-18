import { getChatConfig, tehranPeriod } from "@/lib/chat/config";
import { getChatUsage } from "@/lib/chat/budget";
import { formatNumber, formatToman } from "@/lib/format";

export default async function ChatUsagePanel() {
  const config = getChatConfig();
  let usage: Awaited<ReturnType<typeof getChatUsage>> = null;
  let unavailable = false;
  if (process.env.MONGODB_URI) {
    try { usage = await getChatUsage(); } catch { unavailable = true; }
  }
  const budget = config ? config.budgetMilli / 1000 : 300000;
  const charged = (usage?.chargedMilli ?? 0) / 1000;
  return <section className="admin-panel mt-6" aria-label="مصرف مشاور هوشمند">
    <h2 className="font-bold">مشاور هوشمند خرید</h2>
    <p className="mt-2 text-sm leading-7 text-muted-foreground">
      {config ? "تنظیمات فعال است؛ کیفیت پاسخ و اتصال باید پیش از انتشار بررسی شود." : "غیرفعال؛ کلید سرویس، پیکربندی نرخ ارز و تنظیمات فعال‌سازی سرور را بررسی کنید."}
    </p>
    {config && <p className="mt-2 text-xs leading-6 text-muted-foreground">
      {config.tomanPerUsd !== null
        ? `نرخ دستی محاسبه مصرف: ${formatToman(config.tomanPerUsd)} برای هر دلار (شامل کارمزد).`
        : `نرخ محاسبه مصرف: دلار سرویس نرخ با حاشیه ${formatNumber(config.fxMarginPercent)} درصد؛ تازه‌سازی حداکثر هر پنج دقیقه در زمان درخواست. اگر نرخ معتبر در دسترس نباشد، پاسخ‌های پولی موقتاً متوقف می‌شوند.`}
    </p>}
    {unavailable ? <p className="mt-3 text-sm text-destructive">آمار مصرف فعلاً در دسترس نیست.</p> : <>
      <p className="mt-2 text-xs text-muted-foreground">ماه میلادی به وقت تهران: <bdi>{tehranPeriod()}</bdi></p>
      <dl className="mt-4 grid gap-4 sm:grid-cols-4">
        {[['مصرف برآوردی و رزروها', formatToman(Math.ceil(charged))], ['بودجه ماهانه', formatToman(budget)],
          ['مانده برآوردی', formatToman(Math.max(0, Math.floor(budget - charged)))], ['درخواست / خطا', `${formatNumber(usage?.calls ?? 0)} / ${formatNumber(usage?.errorCount ?? 0)}`]].map(([label, value]) =>
          <div key={label} className="rounded-xl bg-background p-3"><dt className="text-xs text-muted-foreground">{label}</dt><dd className="mt-2 text-sm font-bold">{value}</dd></div>)}
      </dl>
      {(charged >= budget * 0.8 || usage?.halted) && <p role="alert" className="mt-4 text-sm text-destructive">
        {usage?.halted ? "پاسخ‌های پولی به دلیل مغایرت مصرف متوقف شده‌اند؛ صورتحساب سرویس را بررسی کنید." : "بیش از ۸۰ درصد بودجه مصرف یا رزرو شده است. پاسخ‌های پولی در سقف بودجه متوقف می‌شوند."}
      </p>}
    </>}
    <p className="mt-4 text-xs leading-6 text-muted-foreground">این ارقام برآورد محافظه‌کارانه‌اند. اعتبار محدود کلید گپ‌جی‌پی‌تی را نیز تنظیم کنید و نرخ تبدیل و کارمزد را با صورتحساب سرویس تطبیق دهید. پیام‌های مشتری در آمار ذخیره نمی‌شوند.</p>
  </section>;
}
