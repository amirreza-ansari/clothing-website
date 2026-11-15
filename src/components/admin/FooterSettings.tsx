"use client";

import type { FooterContent } from "@/types/site-content";
import { Field } from "@/components/admin/AdminUI";

export default function FooterSettings({ value, onChange }: {
  value: FooterContent;
  onChange: (value: FooterContent) => void;
}) {
  const textFields = [
    { key: "linksTitle", label: "عنوان پیوندهای پایین صفحه" },
    { key: "contactTitle", label: "عنوان اطلاعات تماس پایین صفحه" },
    { key: "contactLinkLabel", label: "متن پیوند تماس پایین صفحه" },
    { key: "contactLinkHref", label: "نشانی پیوند تماس پایین صفحه", ltr: true },
    { key: "logoImage", label: "نشانی تصویر لوگوی پایین صفحه (خالی برای لوگوی اصلی)", ltr: true },
    { key: "logoHref", label: "نشانی پیوند لوگوی پایین صفحه", ltr: true },
    { key: "trustTitle", label: "عنوان نشان اعتماد پایین صفحه" },
    { key: "trustImage", label: "نشانی تصویر نشان اعتماد", ltr: true },
    { key: "trustAlt", label: "توضیح تصویر نشان اعتماد" },
    { key: "trustCode", label: "کد نشان اعتماد", ltr: true },
  ] as const;
  return (
    <section className="space-y-5 rounded-2xl border border-primary/15 bg-primary/5 p-4" aria-labelledby="footer-settings-title">
      <div>
        <h2 id="footer-settings-title" className="font-bold text-foreground">محتوای پایین صفحه</h2>
        <p className="mt-2 text-xs leading-6 text-muted-foreground">
          نام، معرفی، ایمیل و نشانی فروشگاه از فیلدهای بالای همین فرم خوانده می‌شوند.
          شماره‌ها و پیوندهای این بخش مستقل هستند؛ می‌توانید آن‌ها را اضافه، ویرایش یا حذف کنید.
        </p>
      </div>
      <fieldset className="space-y-3">
        <legend className="mb-3 text-sm font-bold">شماره‌های تماس پایین صفحه</legend>
        <p className="text-xs leading-6 text-muted-foreground">شماره‌ها را با ارقام فارسی یا انگلیسی وارد کنید. با حذف همه شماره‌ها، بخش تلفن پنهان می‌شود.</p>
        {value.phones.map((phone, index) => (
          <div key={index} className="grid items-end gap-3 rounded-xl border border-border p-3 sm:grid-cols-[1fr_1fr_auto]">
            <Field label={`شماره تلفن ${(index + 1).toLocaleString("fa-IR")}`}>
              <input type="tel" dir="ltr" required maxLength={40} value={phone.number} onChange={e => onChange({ ...value, phones: value.phones.map((row, i) => i === index ? { ...row, number: e.target.value } : row) })} />
            </Field>
            <Field label={`عنوان شماره ${(index + 1).toLocaleString("fa-IR")}`}>
              <input maxLength={80} value={phone.label} onChange={e => onChange({ ...value, phones: value.phones.map((row, i) => i === index ? { ...row, label: e.target.value } : row) })} />
            </Field>
            <button type="button" className="admin-secondary" aria-label={`حذف شماره ${(index + 1).toLocaleString("fa-IR")}`} onClick={() => onChange({ ...value, phones: value.phones.filter((_, i) => i !== index) })}>حذف شماره</button>
          </div>
        ))}
        <button type="button" className="admin-secondary" disabled={value.phones.length >= 20} onClick={() => onChange({ ...value, phones: [...value.phones, { number: "", label: "تماس با فروشگاه" }] })}>افزودن شماره تماس</button>
      </fieldset>
      <fieldset className="space-y-3">
        <legend className="mb-3 text-sm font-bold">پیوندهای پایین صفحه</legend>
        {value.links.map((link, index) => (
          <div key={index} className="grid items-end gap-3 rounded-xl border border-border p-3 sm:grid-cols-[1fr_1fr_auto]">
            <Field label={`عنوان پیوند ${(index + 1).toLocaleString("fa-IR")}`}>
              <input required maxLength={80} value={link.label} onChange={e => onChange({ ...value, links: value.links.map((row, i) => i === index ? { ...row, label: e.target.value } : row) })} />
            </Field>
            <Field label={`نشانی پیوند ${(index + 1).toLocaleString("fa-IR")}`}>
              <input required dir="ltr" maxLength={2000} value={link.href} onChange={e => onChange({ ...value, links: value.links.map((row, i) => i === index ? { ...row, href: e.target.value } : row) })} />
            </Field>
            <button type="button" className="admin-secondary" aria-label={`حذف پیوند ${(index + 1).toLocaleString("fa-IR")}`} onClick={() => onChange({ ...value, links: value.links.filter((_, i) => i !== index) })}>حذف پیوند</button>
          </div>
        ))}
        <button type="button" className="admin-secondary" disabled={value.links.length >= 30} onClick={() => onChange({ ...value, links: [...value.links, { label: "", href: "" }] })}>افزودن پیوند</button>
      </fieldset>
      <div className="grid gap-5 sm:grid-cols-2">
        {textFields.map(field => (
          <Field key={field.key} label={field.label}>
            <input dir={"ltr" in field ? "ltr" : undefined} maxLength={field.key.endsWith("Href") || field.key.endsWith("Image") ? 2000 : field.key === "trustAlt" || field.key === "trustCode" ? 200 : 100} value={value[field.key]} onChange={e => onChange({ ...value, [field.key]: e.target.value })} />
          </Field>
        ))}
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={value.showTrust} onChange={e => onChange({ ...value, showTrust: e.target.checked })} />
        نمایش نشان اعتماد در پایین صفحه
      </label>
      <Field label="متن حقوق فروشگاه">
        <textarea aria-label="متن حقوق فروشگاه" rows={2} maxLength={500} value={value.copyright} onChange={e => onChange({ ...value, copyright: e.target.value })} aria-describedby="footer-copyright-help" />
      </Field>
      <p id="footer-copyright-help" className="text-xs leading-6 text-muted-foreground">
        برای سال جاری از <bdi dir="ltr">{"{year}"}</bdi> و برای نام فروشگاه از <bdi dir="ltr">{"{storeName}"}</bdi> استفاده کنید. خالی گذاشتن متن، این بخش را پنهان می‌کند.
        نشانی تصاویر و پیوندها باید مسیر داخلی یا نشانی کامل با https باشد. پیوند نشان اعتماد در بخش اینماد همین فرم تنظیم می‌شود.
      </p>
    </section>
  );
}
