import { PageHeading, Badge } from "@/components/admin/AdminUI";
import ChatUsagePanel from "@/components/admin/ChatUsagePanel";
import SettingsForm from "@/components/admin/SettingsForm";
import BranchesForm from "@/components/admin/BranchesForm";
import { getSiteContent } from "@/lib/site-content";
import { ShieldCheck } from "lucide-react";
export default async function SettingsPage() {
  const content = await getSiteContent();
  const services = [
    { label: "پایگاه داده", configured: Boolean(process.env.MONGODB_URI) },
    {
      label: "ذخیره‌سازی تصاویر",
      configured: [
        "LIARA_ENDPOINT",
        "LIARA_BUCKET_NAME",
        "LIARA_ACCESS_KEY",
        "LIARA_SECRET_KEY",
      ].every((key) => Boolean(process.env[key])),
    },
    {
      label: "درگاه زرین‌پال",
      configured: Boolean(process.env.ZARINPAL_MERCHANT_ID),
    },
    { label: "رمز مدیریت", configured: Boolean(process.env.ADMIN_PASSWORD) },
  ];
  return (
    <>
      <PageHeading
        title="تنظیمات فروشگاه"
        description="هویت فروشگاه، اطلاعات تماس، نشانی شعبه‌ها و پیام بالای سایت را به‌روز کنید."
      />
      <SettingsForm content={content} />
      <BranchesForm branches={content.branches} />
      <ChatUsagePanel />
      <section data-mentor="settings-connections" className="admin-panel mt-6">
        <h2 className="mb-4 flex items-center gap-2 font-bold">
          <ShieldCheck className="size-5 text-primary" />
          پیکربندی سرویس‌ها
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {services.map((s) => (
            <div
              key={s.label}
              className="flex items-center justify-between rounded-xl bg-background p-4 text-xs"
            >
              <span>{s.label}</span>
              <Badge tone={s.configured ? "green" : "orange"}>
                {s.configured ? "تنظیم شده" : "نیاز به تنظیم"}
              </Badge>
            </div>
          ))}
        </div>
        <p className="mt-4 text-xs leading-6 text-muted-foreground">
          این وضعیت وجود تنظیمات را نشان می‌دهد و آزمون اتصال نیست. کلیدهای
          محرمانه و تنظیمات پرداخت در متغیرهای محیطی سرور نگهداری می‌شوند.
        </p>
      </section>
    </>
  );
}
