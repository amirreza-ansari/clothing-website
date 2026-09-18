"use client";
import { useState } from "react";
import type { SiteContent } from "@/types/site-content";
import ActionForm from "@/components/admin/ActionForm";
import { Field } from "@/components/admin/AdminUI";
import { saveSiteContent } from "@/app/admin/content-actions";
import { normalizeImageOptimizationSettings } from "@/lib/image-optimization-settings";
export default function SettingsForm({ content }: { content: SiteContent }) {
  const [value, setValue] = useState(() => ({
    storeName: content.storeName,
    tagline: content.tagline,
    phone: content.phone,
    email: content.email,
    announcement: content.announcement,
    address: content.address,
    description: content.description,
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
    <ActionForm action={saveSiteContent} className="admin-panel">
      <input type="hidden" name="scope" value="settings" />
      <input type="hidden" name="payload" value={JSON.stringify(value)} />
      <div className="grid gap-5 sm:grid-cols-2">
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
      <div className="rounded-2xl border border-primary/15 bg-primary/5 p-4">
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
