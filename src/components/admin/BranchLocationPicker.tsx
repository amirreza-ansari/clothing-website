"use client";

import dynamic from "next/dynamic";
import { useId, useState } from "react";
import { MapPin } from "lucide-react";
import { useActionFormBusy } from "./ActionForm";
import type { BranchLocation } from "@/types/site-content";

const LocationMap = dynamic(() => import("./BranchLocationMap"), {
  ssr: false,
  loading: () => <p role="status" className="grid h-80 place-items-center text-sm text-muted-foreground">در حال آماده‌سازی نقشه…</p>,
});

export default function BranchLocationPicker({ label, location, onChange }: {
  label: string;
  location: BranchLocation | null;
  onChange: (location: BranchLocation | null) => void;
}) {
  const [open, setOpen] = useState(false);
  const busy = useActionFormBusy();
  const id = useId();

  return (
    <div className="mt-5 min-w-0 space-y-3 rounded-xl border border-border p-3 sm:p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="inline-flex items-center gap-2 text-sm font-bold"><MapPin className="size-4 text-primary" aria-hidden="true" />موقعیت روی نقشه</span>
        <button type="button" className="admin-secondary" aria-expanded={open} aria-controls={id} onClick={() => setOpen(value => !value)}>
          {open ? "بستن نقشه" : location ? "ویرایش موقعیت روی نقشه" : "انتخاب موقعیت روی نقشه"}
        </button>
      </div>
      <p className="text-xs leading-6 text-muted-foreground">
        {location ? "نقطه انتخاب‌شده با ذخیره اطلاعات شعبه‌ها در صفحه تماس با ما نمایش داده می‌شود." : "هنوز نقطه دقیقی انتخاب نشده است؛ نقشه تماس با ما از نشانی متنی استفاده می‌کند."}
      </p>
      <div id={id} hidden={!open}>
        {open && <LocationMap label={label} location={location} disabled={busy} onChange={onChange} />}
      </div>
      {location && <div className="flex flex-wrap items-center justify-between gap-3">
        <p role="status" className="text-xs leading-6 text-muted-foreground">
          عرض جغرافیایی: <bdi dir="ltr">{location.latitude.toLocaleString("fa-IR", { maximumFractionDigits: 6 })}</bdi>
          {" · "}طول جغرافیایی: <bdi dir="ltr">{location.longitude.toLocaleString("fa-IR", { maximumFractionDigits: 6 })}</bdi>
        </p>
        <button type="button" className="admin-secondary text-destructive" onClick={() => onChange(null)}>حذف نقطه و استفاده از نشانی</button>
      </div>}
    </div>
  );
}
