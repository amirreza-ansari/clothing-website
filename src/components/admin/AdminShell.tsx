"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Dialog } from "radix-ui";
import {
  BookOpen,
  Tags,
  TicketPercent,
  LayoutDashboard,
  Package,
  Layers3,
  ShoppingBag,
  Users,
  MessageSquare,
  PanelsTopLeft,
  Settings2,
  ChartNoAxesCombined,
  ArrowUpLeft,
  Laptop,
  Menu,
  X,
  LogOut,
  ChevronLeft,
} from "lucide-react";
import { adminLogout } from "@/app/admin/actions";
import ThemeToggle from "@/components/landing/ThemeToggle";
const links = [
  { href: "/admin/overview", label: "نمای کلی", icon: LayoutDashboard },
  { href: "/admin/products", label: "محصولات", icon: Package },
  { href: "/admin/brands", label: "برندها", icon: Tags },
  { href: "/admin/categories", label: "دسته‌بندی‌ها", icon: Layers3 },
  { href: "/admin/orders", label: "سفارش‌ها", icon: ShoppingBag },
  { href: "/admin/coupons", label: "تخفیف‌ها", icon: TicketPercent },
  { href: "/admin/users", label: "مشتریان", icon: Users },
  { href: "/admin/reviews", label: "دیدگاه‌ها", icon: MessageSquare },
  { href: "/admin/blog", label: "وبلاگ", icon: BookOpen },
  { href: "/admin/content", label: "ویترین و محتوا", icon: PanelsTopLeft },
  {
    href: "/admin/pricing",
    label: "قیمت‌گذاری پویا",
    icon: ChartNoAxesCombined,
  },
  { href: "/admin/settings", label: "تنظیمات فروشگاه", icon: Settings2 },
];
export default function AdminShell({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const active = links.find((l) => pathname.startsWith(l.href));
  const navigation = (
    <div className="flex h-full flex-col p-5">
      <Link
        href="/admin/overview"
        onClick={() => setOpen(false)}
        className="mb-9 flex items-center gap-3 px-2"
      >
        <span className="flex size-11 items-center justify-center rounded-2xl bg-primary text-white shadow-lg shadow-primary/25">
          <Laptop className="size-6" />
        </span>
        <span>
          <b className="block text-base">لپ ایران</b>
          <span className="text-xs text-muted-foreground">
            مرکز مدیریت فروشگاه
          </span>
        </span>
      </Link>
      <p className="mb-3 px-3 text-[11px] font-bold text-muted-foreground">
        فضای کاری شما
      </p>
      <nav aria-label="مدیریت فروشگاه" className="space-y-1.5">
        {links.map(({ href, label, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            onClick={() => setOpen(false)}
            aria-current={pathname.startsWith(href) ? "page" : undefined}
            className={`flex min-h-12 items-center gap-3 rounded-xl px-3 text-sm transition-colors ${pathname.startsWith(href) ? "bg-primary text-white shadow-md shadow-primary/15" : "text-muted-foreground hover:bg-muted hover:text-foreground"}`}
          >
            <Icon className="size-[19px]" />
            <span className="flex-1 font-medium">{label}</span>
            {pathname.startsWith(href) && <ChevronLeft className="size-4" />}
          </Link>
        ))}
      </nav>
      <div className="mt-auto pt-8">
        <div className="rounded-2xl border border-primary/15 bg-primary/5 p-4">
          <p className="text-sm font-bold">ویترین شما، همیشه در دسترس</p>
          <Link
            href="/"
            target="_blank"
            className="mt-3 flex items-center justify-between text-xs text-primary"
          >
            مشاهده فروشگاه
            <ArrowUpLeft className="size-4" />
          </Link>
        </div>
        <form action={adminLogout}>
          <button className="mt-4 flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-sm text-muted-foreground hover:bg-muted">
            <LogOut className="size-4" />
            خروج از مدیریت
          </button>
        </form>
      </div>
    </div>
  );
  return (
    <div className="admin-workspace min-h-screen bg-background" dir="rtl">
      <a
        href="#admin-main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:z-[100] focus:bg-card focus:p-3"
      >
        رفتن به محتوای اصلی
      </a>
      <aside className="fixed inset-y-0 right-0 z-40 hidden w-64 border-l border-border/70 bg-card lg:block">
        {navigation}
      </aside>
      <div className="min-w-0 lg:pr-64">
        <header className="sticky top-0 z-30 border-b border-border/70 bg-card/90 backdrop-blur-xl">
          <div className="mx-auto flex h-20 max-w-[1500px] items-center justify-between gap-3 px-4 sm:px-8">
            <div className="flex items-center gap-3">
              <Dialog.Root open={open} onOpenChange={setOpen}>
                <Dialog.Trigger
                  aria-label="باز کردن منوی مدیریت"
                  className="flex size-11 items-center justify-center rounded-xl border border-border lg:hidden"
                >
                  <Menu className="size-5" />
                </Dialog.Trigger>
                <Dialog.Portal>
                  <Dialog.Overlay className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-sm" />
                  <Dialog.Content
                    dir="rtl"
                    className="fixed inset-y-0 right-0 z-50 w-[min(86vw,300px)] overflow-y-auto bg-card shadow-2xl"
                  >
                    <Dialog.Title className="sr-only">منوی مدیریت</Dialog.Title>
                    <Dialog.Description className="sr-only">
                      دسترسی به بخش‌های مدیریت فروشگاه
                    </Dialog.Description>
                    <Dialog.Close
                      aria-label="بستن منو"
                      className="absolute left-3 top-3 rounded-lg p-2"
                    >
                      <X className="size-4" />
                    </Dialog.Close>
                    {navigation}
                  </Dialog.Content>
                </Dialog.Portal>
              </Dialog.Root>
              <div>
                <p className="text-[11px] text-muted-foreground">
                  پنل مدیریت <span className="mx-1">/</span> فروشگاه
                </p>
                <p className="mt-1 text-sm font-bold">
                  {active?.label ?? "مدیریت"}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Link
                href="/"
                target="_blank"
                className="hidden items-center gap-2 rounded-xl border border-border px-3 py-2.5 text-xs sm:flex"
              >
                مشاهده سایت
                <ArrowUpLeft className="size-4" />
              </Link>
              <ThemeToggle />
              <span
                className="flex size-10 items-center justify-center rounded-full bg-primary/10 text-sm font-bold text-primary"
                aria-label="مدیر فروشگاه"
              >
                م
              </span>
            </div>
          </div>
        </header>
        <main
          id="admin-main"
          className="mx-auto max-w-[1500px] px-4 py-6 sm:px-8 sm:py-8"
        >
          {children}
        </main>
        <footer className="px-8 pb-6 text-xs text-muted-foreground">
          لپ ایران · فضای مدیریت فروشگاه
        </footer>
      </div>
    </div>
  );
}
