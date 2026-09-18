"use client";
import { useState } from "react";
import type { SiteContent } from "@/types/site-content";
import ActionForm from "@/components/admin/ActionForm";
import { Field } from "@/components/admin/AdminUI";
import { saveSiteContent } from "@/app/admin/content-actions";
export default function SettingsForm({ content }: { content: SiteContent }) {
  const [value, setValue] = useState(() => ({
    storeName: content.storeName,
    tagline: content.tagline,
    phone: content.phone,
    email: content.email,
    announcement: content.announcement,
    address: content.address,
    description: content.description,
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
    </ActionForm>
  );
}
