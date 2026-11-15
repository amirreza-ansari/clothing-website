"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowUpLeft, Plus, Store, Trash2 } from "lucide-react";
import ActionForm from "@/components/admin/ActionForm";
import BranchLocationPicker from "@/components/admin/BranchLocationPicker";
import { Field } from "@/components/admin/AdminUI";
import { saveSiteContent } from "@/app/admin/content-actions";
import { persianPhone } from "@/lib/contact-content";
import type { StoreBranch } from "@/types/site-content";

export default function BranchesForm({ branches }: { branches: StoreBranch[] }) {
  const [value, setValue] = useState(() => branches.map(branch => ({ ...branch, phone: persianPhone(branch.phone) })));
  const update = (id: string, field: Exclude<keyof StoreBranch, "location">, text: string) =>
    setValue(rows => rows.map(row => row.id === id ? { ...row, [field]: text } : row));

  return (
    <section id="branches" className="mt-6 scroll-mt-24" aria-labelledby="branches-heading">
      <ActionForm action={saveSiteContent} className="admin-panel" label="ذخیره اطلاعات شعبه‌ها" focusErrors>
        <input type="hidden" name="scope" value="branches" />
        <input type="hidden" name="payload" value={JSON.stringify(value)} />
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 id="branches-heading" className="flex items-center gap-2 text-lg font-bold"><Store className="size-5 text-primary" aria-hidden="true" />شعبه‌های فروشگاه</h2>
            <p className="mt-2 text-sm leading-7 text-muted-foreground">نام، نشانی، تلفن و موقعیت نقشه هر شعبه در صفحه تماس با ما نمایش داده می‌شود. پس از ویرایش، «ذخیره اطلاعات شعبه‌ها» را بزنید تا تغییرات منتشر شود.</p>
          </div>
          <Link href="/support" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 text-sm text-primary">مشاهده صفحه تماس با ما<ArrowUpLeft className="size-4" aria-hidden="true" /></Link>
        </div>
        <div className="space-y-4">
          {value.map((branch, index) => (
            <fieldset key={branch.id} className="rounded-2xl border border-border bg-background p-4 sm:p-5">
              <legend className="px-2 text-sm font-bold">اطلاعات شعبه {(index + 1).toLocaleString("fa-IR")}</legend>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="نام شعبه"><input required maxLength={80} value={branch.name} onChange={e => update(branch.id, "name", e.target.value)} /></Field>
                <Field label="شماره تلفن شعبه"><input required type="tel" dir="ltr" maxLength={40} value={branch.phone} onChange={e => update(branch.id, "phone", e.target.value)} /></Field>
                <Field label="استان"><input required maxLength={80} value={branch.province} onChange={e => update(branch.id, "province", e.target.value)} /></Field>
                <Field label="شهر یا منطقه"><input required maxLength={80} value={branch.city} onChange={e => update(branch.id, "city", e.target.value)} /></Field>
                <div className="sm:col-span-2"><Field label="نشانی کامل شعبه"><textarea required rows={2} maxLength={500} value={branch.address} onChange={e => update(branch.id, "address", e.target.value)} /></Field></div>
              </div>
              <BranchLocationPicker
                label={`${branch.name || "شعبه"} ${branch.city}`}
                location={branch.location ?? null}
                onChange={location => setValue(rows => rows.map(row => row.id === branch.id ? { ...row, location } : row))}
              />
              <button type="button" aria-label={`حذف ${branch.name || `شعبه ${(index + 1).toLocaleString("fa-IR")}`}`} className="mt-4 inline-flex min-h-10 items-center gap-2 rounded-lg px-2 text-sm text-red-600 dark:text-red-400" onClick={() => setValue(rows => rows.filter(row => row.id !== branch.id))}><Trash2 className="size-4" aria-hidden="true" />حذف شعبه</button>
            </fieldset>
          ))}
          {!value.length && <p className="rounded-xl border border-dashed border-border p-5 text-sm text-muted-foreground">شعبه‌ای برای نمایش ثبت نشده است.</p>}
        </div>
        <button type="button" disabled={value.length >= 20} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-primary/25 px-4 text-sm font-bold text-primary disabled:opacity-50" onClick={() => setValue(rows => [...rows, { id: crypto.randomUUID(), name: "", province: "", city: "", address: "", phone: "" }])}><Plus className="size-4" aria-hidden="true" />افزودن شعبه</button>
      </ActionForm>
    </section>
  );
}
