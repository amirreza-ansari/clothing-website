"use client";

import { useState } from "react";
import Link from "next/link";
import { useResource } from "@/hooks/use-resource";
import RequestError from "@/components/feedback/RequestError";
import { LoadingStatus } from "@/components/feedback/Loading";
import {
  Cable,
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
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { logoutUser } from "@/app/(auth)/actions";
import { Button } from "@/components/ui/button";
import type { AuthUser } from "@/types/user";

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
  Laptop,
  Cable,
  Monitor,
  Headphones,
  Mouse,
  Gamepad2,
  Briefcase,
  Sparkles,
};

interface MegaMenuProps {
  navigation: { label: string; href: string }[];
  isMobileMenuOpen: boolean;
  user?: AuthUser | null;
}

export default function MegaMenu({
  navigation,
  isMobileMenuOpen,
  user = null,
}: MegaMenuProps) {
  const { data, loading, error, retry } = useResource(
    "/api/categories/tree",
    isCategories,
  );
  const categories = data ?? [];
  const [activeCategory, setActiveCategory] = useState<string | null>(null);

  const menuItems = [
    { label: "دسته‌بندی‌ها", href: "#", icon: ChevronDown, hasDropdown: true },
    ...navigation.map((item) => ({ ...item, icon: null, hasDropdown: false })),
  ];

  return (
    <>
      <nav
        aria-label="پیوندهای فروشگاه"
        className="hidden border-t border-border bg-card lg:block"
        onMouseLeave={() => setActiveCategory(null)}
        onKeyDown={(event) => {
          if (event.key === "Escape") setActiveCategory(null);
        }}
      >
        <div className="mx-auto max-w-7xl px-4">
          <ul className="flex items-center gap-1">
            {menuItems.map((item, idx) => (
              <li key={idx} className="relative group">
                {item.hasDropdown ? (
                  <button
                    type="button"
                    aria-expanded={Boolean(activeCategory)}
                    aria-controls="store-category-menu"
                    className="flex items-center gap-1 px-4 py-3 text-sm font-medium hover:text-primary"
                    onMouseEnter={() => setActiveCategory("open")}
                    onClick={() =>
                      setActiveCategory(activeCategory ? null : "open")
                    }
                  >
                    {item.label}
                    <ChevronDown className="size-4" />
                  </button>
                ) : (
                  <Link
                    href={item.href}
                    onMouseEnter={() => setActiveCategory(null)}
                    className="block px-4 py-3 text-sm font-medium hover:text-primary"
                  >
                    {item.label}
                  </Link>
                )}
              </li>
            ))}
          </ul>
        </div>

        {activeCategory && (
          <div
            id="store-category-menu"
            className="absolute left-0 right-0 max-h-[70vh] overflow-y-auto border-t border-border bg-card shadow-lg"
            onMouseEnter={() => setActiveCategory("open")}
            onMouseLeave={() => setActiveCategory(null)}
          >
            <div className="mx-auto max-w-7xl px-4 py-6">
              {loading && (
                <LoadingStatus label="در حال بارگذاری دسته‌بندی‌ها" />
              )}
              {error && <RequestError message={error} onRetry={retry} />}
              {!loading && !error && !categories.length && (
                <p className="text-sm text-muted-foreground">
                  هنوز دسته‌بندی‌ای ثبت نشده است.
                </p>
              )}
              <div className="grid grid-cols-3 gap-8">
                {categories.map((cat) => {
                  const Icon = cat.icon ? iconMap[cat.icon] : Laptop;
                  return (
                    <div key={cat._id}>
                      <div className="mb-4 flex items-center gap-2 text-sm font-bold text-primary">
                        {Icon && <Icon className="size-5" />}
                        <a
                          href={`/category/${cat.slug}`}
                          className="hover:underline"
                        >
                          {cat.name}
                        </a>
                      </div>
                      <ul className="space-y-2">
                        {cat.children?.map((child) => {
                          const ChildIcon = child.icon
                            ? iconMap[child.icon]
                            : null;
                          return (
                            <li key={child._id}>
                              <a
                                href={`/category/${child.slug}`}
                                className="flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
                              >
                                {ChildIcon && <ChildIcon className="size-4" />}
                                <span>{child.name}</span>
                              </a>
                              {child.children && child.children.length > 0 && (
                                <ul className="mr-6 mt-1 space-y-1">
                                  {child.children.map((subChild) => (
                                    <li key={subChild._id}>
                                      <a
                                        href={`/category/${subChild.slug}`}
                                        className="flex items-center gap-1 text-xs text-muted-foreground transition-colors hover:text-foreground"
                                      >
                                        <ChevronLeft className="size-3" />
                                        {subChild.name}
                                      </a>
                                    </li>
                                  ))}
                                </ul>
                              )}
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </nav>

      {isMobileMenuOpen && (
        <div className="border-t border-border bg-card lg:hidden">
          <div className="space-y-1 px-4 py-4">
            {loading && <LoadingStatus label="در حال بارگذاری دسته‌بندی‌ها" />}
            {error && <RequestError message={error} onRetry={retry} />}
            {categories.map((category) => (
              <Link
                key={category._id}
                href={`/category/${category.slug}`}
                className="block rounded-lg px-4 py-2 text-sm font-bold"
              >
                {category.name}
              </Link>
            ))}
            {menuItems
              .filter((item) => !item.hasDropdown)
              .map((item, idx) => (
                <a
                  key={idx}
                  href={item.href}
                  className="flex items-center justify-between rounded-lg px-3 py-2 text-sm font-medium transition-colors hover:bg-muted"
                >
                  <span>{item.label}</span>
                  {item.icon && <item.icon className="size-4" />}
                </a>
              ))}
            {user ? (
              <div className="pt-4 border-t border-border mt-4">
                <div className="mb-3 flex items-center gap-3 rounded-xl bg-muted p-3">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <User className="size-5" />
                  </span>
                  <div className="min-w-0 text-right">
                    <p className="truncate text-sm font-black text-foreground">
                      {user.name}
                    </p>
                    <p
                      className="mt-1 truncate text-xs text-muted-foreground"
                      dir="ltr"
                    >
                      {user.mobileNumber}
                    </p>
                  </div>
                </div>
                <Button
                  asChild
                  variant="ghost"
                  className="mb-2 w-full justify-start"
                >
                  <Link href="/favorites">
                    <Heart className="size-4" />
                    علاقه‌مندی‌های من
                  </Link>
                </Button>
                <form action={logoutUser}>
                  <Button type="submit" variant="outline" className="w-full">
                    <LogOut className="size-4" />
                    خروج از حساب
                  </Button>
                </form>
              </div>
            ) : (
              <div className="pt-4 border-t border-border mt-4">
                <Button asChild variant="outline" className="w-full">
                  <Link href="/login">ورود / ثبت نام</Link>
                </Button>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
