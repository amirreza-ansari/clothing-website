"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { Dialog } from "radix-ui";
import {
  BookOpen,
  NotebookPen,
  Tags,
  TicketPercent,
  LayoutDashboard,
  Package,
  Layers3,
  ShoppingBag,
  Users,
  MessageSquare,
  MessagesSquare,
  PanelsTopLeft,
  Settings2,
  ChartNoAxesCombined,
  ArrowUpLeft,
  Menu,
  X,
  LogOut,
  ChevronLeft,
  Bell,
  PanelRightClose,
  PanelRightOpen,
  MessageCircle,
} from "lucide-react";
import { adminLogout } from "@/app/admin/actions";
import ThemeToggle from "@/components/landing/ThemeToggle";
import BrandLogo from "@/components/brand/BrandLogo";
import MentorProvider, { MentorHelp } from "./mentor/MentorProvider";
import type { AdminNotificationDTO } from "@/types/admin-notification";
import { formatNumber } from "@/lib/format";
const links = [
  { href: "/admin/learn", label: "مرکز آموزش", icon: BookOpen },
  { href: "/admin/overview", label: "نمای کلی", icon: LayoutDashboard },
  { href: "/admin/products", label: "محصولات", icon: Package },
  { href: "/admin/brands", label: "برندها", icon: Tags },
  { href: "/admin/categories", label: "دسته‌بندی‌ها", icon: Layers3 },
  { href: "/admin/orders", label: "سفارش‌ها", icon: ShoppingBag },
  { href: "/admin/coupons", label: "تخفیف‌ها", icon: TicketPercent },
  { href: "/admin/users", label: "مشتریان", icon: Users },
  { href: "/admin/support", label: "پشتیبانی و پیام‌ها", icon: MessagesSquare },
  { href: "/admin/reviews", label: "دیدگاه‌ها", icon: MessageSquare },
  { href: "/admin/blog", label: "وبلاگ", icon: BookOpen },
  { href: "/admin/content", label: "ویترین و محتوا", icon: PanelsTopLeft },
  {
    href: "/admin/pricing",
    label: "قیمت‌گذاری پویا",
    icon: ChartNoAxesCombined,
  },
  { href: "/admin/notes", label: "یادداشت‌ها", icon: NotebookPen },
  { href: "/admin/settings", label: "تنظیمات فروشگاه", icon: Settings2 },
];
export default function AdminShell({
  children,
  initialNotifications,
}: {
  children: React.ReactNode;
  initialNotifications: AdminNotificationDTO[];
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [compact, setCompact] = useState(false);
  const onOverview = pathname === "/admin/overview";
  const [notifications, setNotifications] = useState(initialNotifications);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [loadingNotifications, setLoadingNotifications] = useState(false);
  const active = links.find((l) => pathname.startsWith(l.href));

  const refreshNotifications = useCallback(async () => {
    if (document.visibilityState === "hidden") return;
    try {
      const response = await fetch("/api/admin/notifications", { cache: "no-store" });
      if (!response.ok) return;
      const data = (await response.json()) as { notifications?: AdminNotificationDTO[] };
      if (data.notifications) setNotifications(data.notifications);
    } catch {
      // A temporary polling failure should not interrupt admin work.
    }
  }, []);

  useEffect(() => {
    const interval = window.setInterval(() => void refreshNotifications(), 15000);
    return () => window.clearInterval(interval);
  }, [refreshNotifications]);

  async function openNotification(notification: AdminNotificationDTO) {
    setNotifications((current) => current.filter((item) => item.id !== notification.id));
    setNotificationsOpen(false);
    setLoadingNotifications(true);
    try {
      await fetch(`/api/admin/notifications/${notification.id}`, { method: "DELETE" });
    } finally {
      setLoadingNotifications(false);
      router.push(notification.href);
    }
  }

  function notificationDate(value: string) {
    return new Intl.DateTimeFormat("fa-IR", { dateStyle: "short", timeStyle: "short", timeZone: "Asia/Tehran" }).format(new Date(value));
  }
  const navigation = (
    <div className="flex min-h-full flex-col p-4">
      <Link
        href="/admin/overview"
        aria-label={onOverview && compact ? "مرکز مدیریت فروشگاه" : undefined}
        onClick={() => setOpen(false)}
        className="mb-6 flex shrink-0 items-center gap-3 px-2"
      >
        <BrandLogo tagline="مرکز مدیریت فروشگاه" />
      </Link>
      <p className="mb-3 px-3 text-[11px] font-bold text-muted-foreground">
        فضای کاری شما
      </p>
      <nav aria-label="مدیریت فروشگاه" className="shrink-0 space-y-1">
        {links.map(({ href, label, icon: Icon }) => (
          <Link
            key={href}
            title={onOverview && compact ? label : undefined}
            aria-label={onOverview && compact ? label : undefined}
            href={href}
            onClick={() => setOpen(false)}
            aria-current={pathname.startsWith(href) ? "page" : undefined}
            className={`flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm transition-colors ${pathname.startsWith(href) ? "bg-primary text-white shadow-md shadow-primary/15" : "text-muted-foreground hover:bg-muted hover:text-foreground"}`}
          >
            <Icon className="size-[19px]" />
            <span className="flex-1 font-medium">{label}</span>
            {pathname.startsWith(href) && <ChevronLeft className="size-4" />}
          </Link>
        ))}
      </nav>
      <div className="mt-auto shrink-0 pt-5">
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
          <button aria-label="خروج از مدیریت" title="خروج از مدیریت" className="mt-4 flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-sm text-muted-foreground hover:bg-muted">
            <LogOut className="size-4" />
            خروج از مدیریت
          </button>
        </form>
      </div>
    </div>
  );
  return (
    <MentorProvider><div className="admin-workspace min-h-screen bg-background" data-overview={onOverview || undefined} data-compact={onOverview && compact || undefined} dir="rtl">
      <a
        href="#admin-main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:z-[100] focus:bg-card focus:p-3"
      >
        رفتن به محتوای اصلی
      </a>
      <aside className="fixed inset-y-0 right-0 z-40 hidden h-dvh w-64 overflow-y-auto overscroll-y-contain border-l border-border/70 bg-card [scrollbar-width:thin] lg:block">
        {navigation}
      </aside>
      <div className="min-w-0 lg:pr-64">
        <header className="sticky top-0 z-30 border-b border-border/70 bg-card/90 backdrop-blur-xl">
          <div className="mx-auto flex h-16 max-w-[1500px] sm:h-20 items-center justify-between gap-3 px-4 sm:px-8">
            <div className="flex items-center gap-3">
              {onOverview && <button type="button" aria-label={compact ? "گسترش منوی کناری" : "جمع کردن منوی کناری"} aria-expanded={!compact} onClick={() => setCompact(!compact)} className="hidden size-10 items-center justify-center rounded-xl border border-border hover:bg-muted lg:flex">{compact ? <PanelRightOpen size={18}/> : <PanelRightClose size={18}/>}</button>}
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
                    className="fixed inset-y-0 right-0 z-50 h-dvh w-[min(86vw,300px)] overflow-y-auto overscroll-y-contain bg-card shadow-2xl"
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
              <div className="relative">
                <button
                  type="button"
                  aria-label="اعلان‌ها"
                  aria-expanded={notificationsOpen}
                  onClick={() => setNotificationsOpen((current) => !current)}
                  className="relative flex size-10 items-center justify-center rounded-xl border border-border transition-colors hover:bg-muted"
                >
                  <Bell className="size-[18px]" />
                  {notifications.length > 0 && <span className="absolute -right-1 -top-1 flex min-w-5 items-center justify-center rounded-full bg-accent px-1 py-0.5 text-[10px] font-bold text-white">{formatNumber(notifications.length)}</span>}
                </button>
                {notificationsOpen && <div className="absolute left-0 top-12 z-50 w-[min(90vw,360px)] overflow-hidden rounded-2xl border border-border bg-card shadow-2xl" role="dialog" aria-label="اعلان‌های مدیریت">
                  <div className="flex items-center justify-between border-b border-border px-4 py-3">
                    <strong className="text-sm">اعلان‌ها</strong>
                    <span className="text-[11px] text-muted-foreground">{notifications.length ? `${formatNumber(notifications.length)} مورد جدید` : "همه بررسی شده‌اند"}</span>
                  </div>
                  {notifications.length ? <div className="max-h-[min(60vh,420px)] overflow-y-auto p-2">{notifications.map((notification) => {
                    const Icon = notification.type === "purchase" ? ShoppingBag : MessageCircle;
                    return <button type="button" key={notification.id} onClick={() => void openNotification(notification)} disabled={loadingNotifications} className="flex w-full items-start gap-3 rounded-xl p-3 text-right transition-colors hover:bg-muted disabled:opacity-60">
                      <span className={`mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl ${notification.type === "purchase" ? "bg-primary/10 text-primary" : "bg-orange-500/10 text-orange-600"}`}><Icon className="size-4" /></span>
                      <span className="min-w-0 flex-1"><strong className="block text-xs">{notification.title}</strong><span className="mt-1 block break-words text-[11px] leading-5 text-muted-foreground">{notification.body}</span><time className="mt-1 block text-[10px] text-muted-foreground" dateTime={notification.createdAt}>{notificationDate(notification.createdAt)}</time></span>
                    </button>;
                  })}</div> : <p className="px-4 py-8 text-center text-xs text-muted-foreground">اعلان جدیدی ندارید.</p>}
                </div>}
              </div>
              <MentorHelp />
              <ThemeToggle />
              <span
                className="hidden size-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-bold text-primary sm:flex"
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
    </div></MentorProvider>
  );
}
