"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { usePathname } from "next/navigation";
import styles from "./MegaMenu.module.css";
import Link from "next/link";
import { Dialog } from "radix-ui";
import ThemeToggle from "./ThemeToggle";
import { useResource } from "@/hooks/use-resource";
import RequestError from "@/components/feedback/RequestError";
import { LoadingStatus } from "@/components/feedback/Loading";
import {
  Cable,
  Cpu,
  Grid2X2,
  HardDrive,
  Keyboard,
  LayoutGrid,
  Smartphone,
  Tablet,
  ChevronDown,
  ChevronLeft,
  Gamepad2,
  Headphones,
  Heart,
  Laptop,
  LogOut,
  Monitor,
  Mouse,
  Sparkles,
  Briefcase,
  User,
  X,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { logoutUser } from "@/app/(auth)/actions";
import { Button } from "@/components/ui/button";
import type { AuthUser } from "@/types/user";
import { BrandMark } from "@/components/brand/BrandLogo";

interface Category {
  _id: string;
  name: string;
  slug: string;
  icon: string | null;
  children?: Category[];
}

function isCategories(value: unknown): value is Category[] {
  return (
    Array.isArray(value) &&
    value.every(
      (item) =>
        item &&
        typeof item === "object" &&
        typeof item._id === "string" &&
        typeof item.name === "string" &&
        typeof item.slug === "string" &&
        (item.children === undefined || isCategories(item.children)),
    )
  );
}

const iconMap: Record<string, LucideIcon> = {
  laptop: Laptop,
  cable: Cable,
  cpu: Cpu,
  grid2x2: Grid2X2,
  harddrive: HardDrive,
  keyboard: Keyboard,
  layoutgrid: LayoutGrid,
  smartphone: Smartphone,
  tablet: Tablet,
  monitor: Monitor,
  headphones: Headphones,
  mouse: Mouse,
  gamepad2: Gamepad2,
  briefcase: Briefcase,
  sparkles: Sparkles,
};

interface MegaMenuProps {
  navigation: { label: string; href: string }[];
  onMobileNavigate: () => void;
  storeName: string;
  user?: AuthUser | null;
}

export default function MegaMenu({
  navigation,
  onMobileNavigate,
  storeName,
  user = null,
}: MegaMenuProps) {
  const { data, loading, error, retry } = useResource(
    "/api/categories/tree",
    isCategories,
  );
  // showOnHome only controls CategoryIcons below the homepage carousel.
  const categories = data ?? [];
  const pathname = usePathname();
  const [openPath, setOpenPath] = useState<string | null>(null);
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const isOpen = openPath === pathname;
  const selectedCategory = categories.find((category) => category._id === activeCategory) ?? categories[0];
  const triggerRef = useRef<HTMLButtonElement>(null);
  const navRef = useRef<HTMLElement>(null);
  const focusCategoryOnOpen = useRef(false);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  function cancelClose() {
    if (closeTimer.current) clearTimeout(closeTimer.current);
  }

  function closeMenu() {
    cancelClose();
    focusCategoryOnOpen.current = false;
    setOpenPath(null);
  }

  function openMenu() {
    cancelClose();
    setOpenPath(pathname);
  }

  function scheduleClose() {
    cancelClose();
    closeTimer.current = setTimeout(() => setOpenPath(null), 160);
  }

  useEffect(() => () => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
  }, []);

  useEffect(() => {
    if (!isOpen || !data || !focusCategoryOnOpen.current) return;
    if (document.activeElement === triggerRef.current) {
      navRef.current?.querySelector<HTMLButtonElement>('[role="tab"][aria-selected="true"]')?.focus();
    }
    focusCategoryOnOpen.current = false;
  }, [isOpen, data]);

  useEffect(() => {
    if (!isOpen) return;
    const nav = navRef.current;
    function updatePosition() {
      if (window.innerWidth < 1024) setOpenPath(null);
      if (nav) nav.style.setProperty("--menu-top", `${nav.getBoundingClientRect().bottom}px`);
    }
    function dismiss(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      if (closeTimer.current) clearTimeout(closeTimer.current);
      setOpenPath(null);
      if (nav?.contains(document.activeElement)) triggerRef.current?.focus();
    }
    updatePosition();
    const observer = new ResizeObserver(updatePosition);
    if (nav?.parentElement) observer.observe(nav.parentElement);
    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, { passive: true });
    document.addEventListener("keydown", dismiss);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition);
      document.removeEventListener("keydown", dismiss);
    };
  }, [isOpen]);

  return (
    <>
      {isOpen && createPortal(
        <div
          aria-hidden="true"
          className={styles.backdrop}
          onClick={closeMenu}
          onMouseEnter={scheduleClose}
        />,
        document.body,
      )}
      <nav
        ref={navRef}
        aria-label="پیوندهای فروشگاه"
        className={`relative hidden border-t border-border bg-card lg:block ${styles.navigation}`}
        onMouseEnter={cancelClose}
        onMouseLeave={scheduleClose}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) closeMenu();
        }}
      >
        <div className="mx-auto max-w-7xl px-4">
          <ul className="flex items-center gap-1">
            <li className="shrink-0">
              <button
                ref={triggerRef}
                type="button"
                aria-expanded={isOpen}
                aria-controls="store-category-menu"
                className={`${styles.trigger} ${isOpen ? styles.triggerActive : ""}`}
                onMouseEnter={openMenu}
                onClick={() => isOpen ? closeMenu() : openMenu()}
                onKeyDown={(event) => {
                  if (event.key === "ArrowDown") {
                    event.preventDefault();
                    focusCategoryOnOpen.current = true;
                    openMenu();
                    navRef.current?.querySelector<HTMLButtonElement>('[role="tab"][aria-selected="true"]')?.focus();
                  }
                }}
              >
                <LayoutGrid className="size-[18px]" aria-hidden="true" />
                دسته‌بندی‌ها
                <ChevronDown className={`size-3.5 transition-transform motion-reduce:transition-none ${isOpen ? "rotate-180" : ""}`} aria-hidden="true" />
              </button>
            </li>
            <li aria-hidden="true" className="mx-3 h-5 w-px bg-border" />
            {navigation.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  onMouseEnter={closeMenu}
                  onFocus={closeMenu}
                  className="block px-4 py-3.5 text-sm font-medium text-muted-foreground transition-colors hover:text-primary"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        {isOpen && (
          <div className={styles.positioner} onMouseEnter={cancelClose}>
            <div id="store-category-menu" className={styles.menu}>
              {loading ? (
                <div className="flex min-h-72 items-center justify-center p-8">
                  <LoadingStatus label="در حال بارگذاری دسته‌بندی‌ها" />
                </div>
              ) : error ? (
                <div className="p-8"><RequestError message={error} onRetry={retry} /></div>
              ) : !selectedCategory ? (
                <div className="flex min-h-56 flex-col items-center justify-center gap-4 p-8">
                  <LayoutGrid className="size-8 text-primary" aria-hidden="true" />
                  <p className="text-sm text-muted-foreground">هنوز دسته‌بندی‌ای ثبت نشده است.</p>
                  <Link href="/products" onClick={closeMenu} className="text-sm font-bold text-primary">مشاهده همه محصولات</Link>
                </div>
              ) : (
                <div className={styles.layout}>
                  <div className={styles.sidebar}>
                    <p className={styles.eyebrow}>دسته‌بندی محصولات</p>
                    <div
                      role="tablist"
                      aria-label="دسته‌بندی محصولات"
                      aria-orientation="vertical"
                      className={styles.categoryList}
                      onKeyDown={(event) => {
                        const keys = ["ArrowDown", "ArrowUp", "Home", "End"];
                        if (!keys.includes(event.key)) return;
                        event.preventDefault();
                        const current = categories.findIndex((category) => category._id === selectedCategory._id);
                        const next = event.key === "Home" ? 0 : event.key === "End" ? categories.length - 1 : (current + (event.key === "ArrowDown" ? 1 : -1) + categories.length) % categories.length;
                        setActiveCategory(categories[next]._id);
                        event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="tab"]')[next]?.focus();
                      }}
                    >
                      {categories.map((category) => {
                        const Icon = iconMap[category.icon?.toLowerCase() ?? ""] ?? LayoutGrid;
                        const selected = category._id === selectedCategory._id;
                        return (
                          <button
                            key={category._id}
                            id={`category-tab-${category._id}`}
                            type="button"
                            role="tab"
                            aria-selected={selected}
                            aria-controls="store-category-panel"
                            tabIndex={selected ? 0 : -1}
                            className={`${styles.category} ${selected ? styles.categoryActive : ""}`}
                            onMouseEnter={() => setActiveCategory(category._id)}
                            onFocus={() => setActiveCategory(category._id)}
                            onClick={() => setActiveCategory(category._id)}
                          >
                            <Icon className="size-5 shrink-0" strokeWidth={1.7} aria-hidden="true" />
                            <span className="flex-1">{category.name}</span>
                            <ChevronLeft className="size-3.5 shrink-0" aria-hidden="true" />
                          </button>
                        );
                      })}
                    </div>
                    <Link href="/products" className={styles.allProducts} onClick={closeMenu}>
                      <Grid2X2 className="size-4" aria-hidden="true" />
                      همه محصولات فروشگاه
                      <ChevronLeft className="mr-auto size-3.5" aria-hidden="true" />
                    </Link>
                  </div>

                  <div
                    key={selectedCategory._id}
                    id="store-category-panel"
                    role="tabpanel"
                    aria-labelledby={`category-tab-${selectedCategory._id}`}
                    tabIndex={0}
                    className={styles.content}
                  >
                    <div className={styles.contentHeader}>
                      <div>
                        <p className="mb-1.5 text-[11px] text-muted-foreground">دنیای تکنولوژی، انتخاب شما</p>
                        <h2 className="text-lg font-extrabold">{selectedCategory.name}</h2>
                      </div>
                      <Link href={`/category/${selectedCategory.slug}`} onClick={closeMenu} className={styles.browseLink}>
                        همه محصولات {selectedCategory.name}
                        <ChevronLeft className="size-4 shrink-0" aria-hidden="true" />
                      </Link>
                    </div>

                    {selectedCategory.children?.length ? (
                      <div className={styles.columns}>
                        {selectedCategory.children.map((child) => (
                          <section key={child._id} className={styles.group}>
                            <h3>
                              <Link href={`/category/${child.slug}`} className={styles.groupTitle} onClick={closeMenu}>
                                <span>{child.name}</span>
                                <ChevronLeft className="size-3.5 shrink-0" aria-hidden="true" />
                              </Link>
                            </h3>
                            {child.children?.length ? (
                              <ul className="mt-3 space-y-1">
                                {child.children.map((subChild) => (
                                  <li key={subChild._id}>
                                    <Link href={`/category/${subChild.slug}`} className={styles.childLink} onClick={closeMenu}>
                                      {subChild.name}
                                    </Link>
                                  </li>
                                ))}
                              </ul>
                            ) : (
                              <Link href={`/category/${child.slug}`} className={`${styles.childLink} mt-3`} onClick={closeMenu}>مشاهده محصولات</Link>
                            )}
                          </section>
                        ))}
                      </div>
                    ) : (
                      <Link href={`/category/${selectedCategory.slug}`} onClick={closeMenu} className={styles.emptyCategory}>
                        <Monitor className="size-10 text-primary" strokeWidth={1.3} aria-hidden="true" />
                        <span className="font-bold">محصولات {selectedCategory.name} را ببینید</span>
                        <span className="flex items-center gap-2 text-xs text-primary">مشاهده و مقایسه محصولات <ChevronLeft className="size-3.5" aria-hidden="true" /></span>
                      </Link>
                    )}
                    <div className={styles.contentFooter}>
                      <span className="flex items-center gap-2"><span className="size-1.5 rounded-full bg-accent" />انتخاب دقیق‌تر، خرید مطمئن‌تر</span>
                      <Link href="/support" onClick={closeMenu} className="flex items-center gap-1.5 transition-colors hover:text-primary">راهنمای خرید <ChevronLeft className="size-3" aria-hidden="true" /></Link>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </nav>

      <Dialog.Portal>
        <Dialog.Overlay className={styles.mobileBackdrop} />
        <Dialog.Content dir="rtl" className={styles.mobileDrawer}>
          <div className={styles.mobileHeader}>
            <BrandMark />
            <div className="min-w-0 flex-1">
              <Dialog.Title className="truncate text-xl font-black">{storeName}</Dialog.Title>
              <Dialog.Description className="mt-1 text-[11px] text-muted-foreground">
                دسته‌بندی‌ها و راهنمای خرید
              </Dialog.Description>
            </div>
            <Dialog.Close asChild>
              <Button variant="ghost" size="icon" aria-label="بستن منوی فروشگاه">
                <X className="size-5" aria-hidden="true" />
              </Button>
            </Dialog.Close>
          </div>

          <div className={styles.mobileScroll}>
            {user ? (
              <div className="mb-5 flex items-center gap-3 rounded-2xl border border-border bg-muted/50 p-3">
                <User className="size-5 shrink-0 text-primary" aria-hidden="true" />
                <Link href="/account" onClick={onMobileNavigate} aria-label="حساب کاربری" className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold">{user.name}</p>
                  <p className="mt-1 text-right text-xs text-muted-foreground" dir="ltr">{user.mobileNumber}</p>
                </Link>
                <form action={logoutUser}>
                  <Button type="submit" variant="ghost" size="icon" aria-label="خروج از حساب کاربری">
                    <LogOut className="size-4" aria-hidden="true" />
                  </Button>
                </form>
              </div>
            ) : (
              <Link href="/login" onClick={onMobileNavigate} className={styles.mobileAccount}>
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <User className="size-5" aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-bold">ورود / ثبت نام</span>
                  <span className="mt-1 block text-[11px] text-muted-foreground">پیگیری سفارش‌ها و خرید آسان‌تر</span>
                </span>
                <ChevronLeft className="size-4 text-primary" aria-hidden="true" />
              </Link>
            )}

            <nav aria-label="دسته‌بندی محصولات موبایل">
              <div className="mb-3 flex items-center justify-between gap-2 px-1">
                <h2 className="text-xs font-bold text-muted-foreground">دسته‌بندی محصولات</h2>
                <Link href="/products" onClick={onMobileNavigate} className="flex min-h-11 items-center gap-1 text-xs font-bold text-primary">
                  همه محصولات <ChevronLeft className="size-3.5" aria-hidden="true" />
                </Link>
              </div>
              {loading ? <LoadingStatus label="در حال بارگذاری دسته‌بندی‌ها" />
                : error ? <RequestError message={error} onRetry={retry} />
                : categories.length ? (
                  <ul className="space-y-2">
                    {categories.map((category) => (
                      <MobileCategory key={category._id} category={category} onNavigate={onMobileNavigate} />
                    ))}
                  </ul>
                ) : <p className="rounded-xl bg-muted p-4 text-sm text-muted-foreground">هنوز دسته‌بندی‌ای ثبت نشده است.</p>}
            </nav>

            <nav aria-label="پیوندهای فروشگاه موبایل" className="mt-6 border-t border-border pt-5">
              <h2 className="mb-2 px-3 text-xs font-bold text-muted-foreground">دسترسی سریع</h2>
              {navigation.map((item) => (
                <Link key={item.href} href={item.href} onClick={onMobileNavigate}
                  aria-current={pathname === item.href ? "page" : undefined}
                  className={styles.mobileQuickLink}>
                  {item.label}<ChevronLeft className="size-3.5 text-muted-foreground" aria-hidden="true" />
                </Link>
              ))}
              <Link href="/favorites" onClick={onMobileNavigate} className={styles.mobileQuickLink}>
                علاقه‌مندی‌های من <Heart className="size-4 text-muted-foreground" aria-hidden="true" />
              </Link>
            </nav>
          </div>

          <div className={styles.mobileFooter}>
            <span className="text-xs font-medium text-muted-foreground">حالت نمایش</span>
            <ThemeToggle />
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </>
  );
}

function MobileCategory({ category, onNavigate, nested = false }: {
  category: Category;
  onNavigate: () => void;
  nested?: boolean;
}) {
  const Icon = iconMap[category.icon?.toLowerCase() ?? ""] ?? LayoutGrid;
  const label = (
    <>
      {!nested && <span className={styles.mobileCategoryIcon}><Icon className="size-5" strokeWidth={1.7} aria-hidden="true" /></span>}
      <span className="min-w-0 flex-1">{category.name}</span>
    </>
  );

  return (
    <li className={nested ? styles.mobileNestedCategory : styles.mobileCategory}>
      {category.children?.length ? (
        <details>
          <summary className={styles.mobileCategoryRow}>
            {label}<ChevronDown className={styles.mobileChevron} aria-hidden="true" />
          </summary>
          <div className={styles.mobileChildren}>
            <Link href={`/category/${category.slug}`} onClick={onNavigate} className={styles.mobileBrowseLink}>
              همه محصولات {category.name}<ChevronLeft className="size-3.5 shrink-0" aria-hidden="true" />
            </Link>
            <ul>
              {category.children.map((child) => (
                <MobileCategory key={child._id} category={child} onNavigate={onNavigate} nested />
              ))}
            </ul>
          </div>
        </details>
      ) : (
        <Link href={`/category/${category.slug}`} onClick={onNavigate} className={styles.mobileCategoryRow}>
          {label}<ChevronLeft className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
        </Link>
      )}
    </li>
  );
}
