import Link from "next/link";
import { Search, Inbox, ChevronLeft, ChevronRight } from "lucide-react";
export function PageHeading({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
      <div>
        <h1 data-mentor="page-heading" className="text-2xl font-extrabold tracking-tight sm:text-3xl">
          {title}
        </h1>
        <p className="mt-2 text-sm leading-7 text-muted-foreground">
          {description}
        </p>
      </div>
      {action}
    </div>
  );
}
export function EmptyState({ text }: { text: string }) {
  return (
    <div className="admin-panel flex flex-col items-center gap-3 border-dashed py-14 text-center">
      <Inbox className="size-10 text-muted-foreground/50" />
      <p className="text-sm text-muted-foreground">{text}</p>
    </div>
  );
}
export function SearchFilter({
  q,
  status,
  options = [],
  children,
}: {
  q: string;
  status?: string;
  options?: { value: string; label: string }[];
  children?: React.ReactNode;
}) {
  return (
    <form data-mentor="search" className="admin-panel mb-5 flex flex-col gap-3 sm:flex-row">
      <div className="relative flex-1">
        <Search className="absolute right-3 top-3.5 size-4 text-muted-foreground" />
        <input
          type="search"
          name="q"
          defaultValue={q}
          placeholder="جستجو…"
          aria-label="جستجو"
          style={{ paddingRight: 36 }}
          maxLength={100}
        />
      </div>
      {options.length > 0 && (
        <select
          name="status"
          aria-label="فیلتر وضعیت"
          defaultValue={status ?? ""}
          className="sm:max-w-52"
        >
          <option value="">همه وضعیت‌ها</option>
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      )}
      {children}
      <button className="admin-button">جستجو و فیلتر</button>
    </form>
  );
}
export function Pagination({
  page,
  total,
  path,
  q = "",
  status = "",
  extraParams = {},
}: {
  page: number;
  total: number;
  path: string;
  q?: string;
  status?: string;
  extraParams?: Record<string, string>;
}) {
  const pages = Math.max(1, Math.ceil(total / 20));
  const href = (p: number) =>
    `${path}?${new URLSearchParams({ ...extraParams, page: String(p), q, status })}`;
  return (
    <div className="mt-6 flex flex-wrap items-center justify-between gap-3 text-xs text-muted-foreground">
      <span>
        {total.toLocaleString("fa-IR")} مورد · صفحه{" "}
        {page.toLocaleString("fa-IR")} از {pages.toLocaleString("fa-IR")}
      </span>
      <div className="flex gap-2">
        {page > 1 && (
          <Link href={href(page - 1)} className="admin-secondary">
            <ChevronRight className="size-4" />
            قبلی
          </Link>
        )}
        {page < pages && (
          <Link href={href(page + 1)} className="admin-secondary">
            بعدی
            <ChevronLeft className="size-4" />
          </Link>
        )}
      </div>
    </div>
  );
}
export function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block min-w-0 space-y-2 text-xs font-medium text-muted-foreground">
      <span>{label}</span>
      {children}
    </label>
  );
}
export function Badge({
  children,
  tone = "blue",
}: {
  children: React.ReactNode;
  tone?: "blue" | "green" | "orange" | "gray";
}) {
  const colors = {
    blue: "bg-primary/10 text-primary",
    green: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
    orange: "bg-orange-500/10 text-orange-700 dark:text-orange-400",
    gray: "bg-muted text-muted-foreground",
  };
  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-medium ${colors[tone]}`}
    >
      {children}
    </span>
  );
}
