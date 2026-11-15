"use client";
import { useState } from "react";
import type { SiteContent } from "@/types/site-content";
import ActionForm from "@/components/admin/ActionForm";
import { Field } from "@/components/admin/AdminUI";
import { saveSiteContent } from "@/app/admin/content-actions";
import { normalizeImageOptimizationSettings } from "@/lib/image-optimization-settings";
import FooterSettings from "@/components/admin/FooterSettings";
import { withFooterContent } from "@/lib/footer-content";
export default function SettingsForm({ content }: { content: SiteContent }) {
  const [value, setValue] = useState(() => ({
    storeName: content.storeName,
    tagline: content.tagline,
    phone: content.phone,
    email: content.email,
    announcement: content.announcement,
    address: content.address,
    description: content.description,
    enamadVerificationFilename: content.enamadVerificationFilename,
    enamadUrl: withFooterContent(content).enamadUrl,
    footer: withFooterContent(content).footer,
    imageOptimization: normalizeImageOptimizationSettings(content.imageOptimization),
  }));
  const fields = [
    { key: "storeName", label: "نام فروشگاه" },
    { key: "tagline", label: "شعار فروشگاه" },
    { key: "phone", label: "تلفن پشتیبانی" },
    { key: "email", label: "ایمیل پشتیبانی" },
    {
      key: "announcement",
      label: "نوار اعلان بالای سایت (خالی برای مخفی کردن)",
    },
    { key: "address", label: "نشانی فروشگاه" },
    { key: "description", label: "معرفی فروشگاه و توضیحات سئو" },
  ] as const;
  return (
    <ActionForm mentorId="settings" action={saveSiteContent} className="admin-panel">
      <input type="hidden" name="scope" value="settings" />
      <input type="hidden" name="payload" value={JSON.stringify(value)} />
      <div data-mentor="settings-identity" className="grid gap-5 sm:grid-cols-2">
        {fields.map(({ key, label }) => (
          <Field key={key} label={label}>
            <input
              required={key === "storeName"}
              type={key === "email" ? "email" : "text"}
              dir={["phone", "email"].includes(key) ? "ltr" : undefined}
              value={value[key]}
              onChange={(e) =>
                setValue((v) => ({ ...v, [key]: e.target.value }))
              }
            />
          </Field>
        ))}
      </div>
      <FooterSettings value={value.footer} onChange={footer => setValue(v => ({ ...v, footer }))} />
      <div data-mentor="settings-enamad" className="rounded-2xl border border-primary/15 bg-primary/5 p-4">
        <h2 className="font-bold text-foreground">نماد اعتماد الکترونیکی</h2>
        <p id="enamad-filename-help" className="mt-2 text-xs leading-6 text-muted-foreground">
          نام فایل اعلام‌شده توسط اینماد را همراه پسوند وارد کنید؛ برای نمونه 232474.txt.
          پس از ذخیره، یک فایل متنی خالی در نشانی اصلی سایت در دسترس خواهد بود.
          با تغییر نام، نشانی قبلی غیرفعال می‌شود؛ برای غیرفعال کردن تأیید، این فیلد را خالی کنید.
        </p>
        <div className="mt-4 grid gap-5 sm:grid-cols-2">
          <Field label="نام فایل تأیید اینماد">
            <input
              type="text"
              dir="ltr"
              maxLength={128}
              autoCapitalize="none"
              spellCheck={false}
              aria-describedby="enamad-filename-help"
              placeholder="232474.txt"
              value={value.enamadVerificationFilename}
              onChange={(e) => setValue((v) => ({ ...v, enamadVerificationFilename: e.target.value }))}
            />
          </Field>
          <Field label="پیوند صفحه اینماد">
            <input
              type="url"
              dir="ltr"
              maxLength={2000}
              autoCapitalize="none"
              spellCheck={false}
              aria-describedby="enamad-url-help"
              placeholder="https://trustseal.enamad.ir/..."
              value={value.enamadUrl}
              onChange={(e) => setValue((v) => ({ ...v, enamadUrl: e.target.value }))}
            />
          </Field>
        </div>
        <p id="enamad-url-help" className="mt-3 text-xs leading-6 text-muted-foreground">
          پیوند کامل صفحه اینماد خود را با https وارد کنید. با کلیک روی نشان پایین سایت،
          این صفحه در زبانه جدید باز می‌شود. خالی بودن پیوند، نشان را بدون پیوند نمایش می‌دهد.
        </p>
        {content.enamadVerificationFilename && (
          <p className="mt-3 text-xs leading-6 text-muted-foreground">
            نشانی تأیید ذخیره‌شده:{" "}
            <a
              href={`/${content.enamadVerificationFilename}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-block max-w-full break-all text-primary underline underline-offset-4"
              dir="ltr"
            >
              /{content.enamadVerificationFilename}
            </a>
          </p>
        )}
      </div>
      <div data-mentor="settings-images" className="rounded-2xl border border-primary/15 bg-primary/5 p-4">
        <h2 className="font-bold text-foreground">بهینه‌سازی تصاویر آپلودی</h2>
        <p className="mt-2 text-xs leading-6 text-muted-foreground">
          تصاویر جدید پیش از ذخیره در فضای ابری کوچک می‌شوند و نسبت تصویر حفظ می‌شود.
        </p>
        <div className="mt-4 grid gap-5 sm:grid-cols-3">
          <Field label="حداکثر ضلع تصویر (پیکسل)">
            <input
              type="number"
              min={512}
              max={4096}
              step={1}
              value={value.imageOptimization.maxLongEdge}
              onChange={(e) =>
                setValue((v) => ({
                  ...v,
                  imageOptimization: {
                    ...v.imageOptimization,
                    maxLongEdge: Number(e.target.value),
                  },
                }))
              }
            />
          </Field>
          <Field label="کیفیت ترجیحی (۶۰ تا ۹۵)">
            <input
              type="number"
              min={60}
              max={95}
              step={1}
              value={value.imageOptimization.quality}
              onChange={(e) =>
                setValue((v) => ({
                  ...v,
                  imageOptimization: {
                    ...v.imageOptimization,
                    quality: Number(e.target.value),
                  },
                }))
              }
            />
          </Field>
          <Field label="حجم هدف (کیلوبایت)">
            <input
              type="number"
              min={100}
              max={1024}
              step={1}
              value={Math.round(value.imageOptimization.targetBytes / 1024)}
              onChange={(e) =>
                setValue((v) => ({
                  ...v,
                  imageOptimization: {
                    ...v.imageOptimization,
                    targetBytes: Number(e.target.value) * 1024,
                  },
                }))
              }
            />
          </Field>
        </div>
        <p className="mt-3 text-[11px] leading-5 text-muted-foreground">
          تصاویر ثابت با حفظ شفافیت به WebP تبدیل می‌شوند. برای رسیدن به حجم هدف، کیفیت
          تا ۶۰ و در صورت نیاز ابعاد کاهش می‌یابد. تصاویر متحرک GIF بدون کاهش حجم
          نگهداری می‌شوند. این تنظیمات فقط برای بارگذاری‌های جدید است.
        </p>
      </div>
    </ActionForm>
  );
}
