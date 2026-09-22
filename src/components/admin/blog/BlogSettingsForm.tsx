"use client";
import { useState } from "react";
import ActionForm from "@/components/admin/ActionForm";
import { saveBlogSettings } from "@/app/admin/blog-actions";
import type { BlogSettings } from "@/types/blog";
export default function BlogSettingsForm({
  settings,
  posts,
}: {
  settings: BlogSettings;
  posts: { id: string; title: string; published: boolean }[];
}) {
  const [value, setValue] = useState(settings);
  return (
    <ActionForm mentorId="blog-settings" action={saveBlogSettings}>
      <input type="hidden" name="payload" value={JSON.stringify(value)} />
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="space-y-4 rounded-2xl border border-border bg-card p-6">
          <h2 className="font-bold">عنوان‌ها و معرفی</h2>
          {(
            [
              ["title", "عنوان وبلاگ"],
              ["eyebrow", "عبارت بالای عنوان"],
              ["browseLabel", "عنوان پیوند فروشگاه"],
              ["browseUrl", "نشانی پیوند فروشگاه"],
              ["description", "توضیح وبلاگ"],
              ["featuredTitle", "عنوان پیشنهاد سردبیر"],
              ["latestTitle", "عنوان جدیدترین‌ها"],
              ["popularTitle", "عنوان پربحث‌ترین‌ها"],
              ["socialTitle", "عنوان شبکه‌های اجتماعی"],
              ["relatedTitle", "عنوان مقالات مرتبط"],
            ] as const
          ).map(([key, label]) => (
            <label key={key} className="block space-y-2 text-xs">
              {label}
              <input
                value={value[key]}
                onChange={(e) => setValue({ ...value, [key]: e.target.value })}
                required
              />
            </label>
          ))}
        </section>
        <section className="space-y-5 rounded-2xl border border-border bg-card p-6">
          <h2 className="font-bold">نمایش بخش‌ها</h2>
          {!value.latestVisible && (
            <p className="rounded-xl bg-orange-500/10 p-3 text-xs leading-6">
              فهرست جدیدترین مقاله‌ها پنهان است. مقاله‌های خارج از پیشنهاد
              سردبیر از پیوند «همه مقالات» قابل دسترسی خواهند بود.
            </p>
          )}
          {(
            [
              ["featuredVisible", "پیشنهاد سردبیر"],
              ["latestVisible", "جدیدترین مقاله‌ها"],
              ["popularVisible", "پربحث‌ترین‌ها"],
              ["socialVisible", "شبکه‌های اجتماعی"],
            ] as const
          ).map(([key, label]) => (
            <label key={key} className="flex items-center gap-3 text-sm">
              <input
                type="checkbox"
                checked={value[key]}
                onChange={(e) =>
                  setValue({ ...value, [key]: e.target.checked })
                }
              />
              {label}
            </label>
          ))}
          {(
            [
              ["pageSize", "تعداد مقاله در هر صفحه", 48],
              ["featuredLimit", "تعداد مقاله ویژه", 6],
              ["sidebarLimit", "تعداد مقاله ستون کناری", 12],
              ["relatedLimit", "تعداد مقاله مرتبط", 12],
            ] as const
          ).map(([key, label, max]) => (
            <label key={key} className="block space-y-2 text-xs">
              {label}
              <input
                type="number"
                min={1}
                max={max}
                value={value[key]}
                onChange={(e) =>
                  setValue({ ...value, [key]: Number(e.target.value) })
                }
                required
              />
            </label>
          ))}
          <label className="block space-y-2 text-xs">
            ترتیب ستون کناری
            <select
              value={value.sidebarOrder[0]}
              onChange={(e) =>
                setValue({
                  ...value,
                  sidebarOrder:
                    e.target.value === "social"
                      ? ["social", "popular"]
                      : ["popular", "social"],
                })
              }
            >
              <option value="popular">ابتدا پربحث‌ترین‌ها</option>
              <option value="social">ابتدا شبکه‌های اجتماعی</option>
            </select>
          </label>
        </section>
        <section className="space-y-4 rounded-2xl border border-border bg-card p-6">
          <h2 className="font-bold">انتخاب و ترتیب مقاله‌های ویژه</h2>
          <p className="text-xs leading-6 text-muted-foreground">
            اولویت نمایش از بالا به پایین است. جایگاه‌های خالی با مقاله‌های جدید
            پر می‌شوند. پیش‌نویس‌ها و مقاله‌های منتشرنشده نمایش داده نمی‌شوند.
            انتخاب مقاله در این بخش، آن را منتشر نمی‌کند.
          </p>
          {Array.from({ length: 6 }, (_, i) => (
            <label key={i} className="block space-y-2 text-xs">
              جایگاه {(i + 1).toLocaleString("fa-IR")}
              <select
                value={value.featuredIds[i] ?? ""}
                onChange={(e) => {
                  const ids = [...value.featuredIds];
                  ids[i] = e.target.value;
                  setValue({ ...value, featuredIds: ids });
                }}
              >
                <option value="">انتخاب خودکار</option>
                {posts.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title}
                    {p.published ? "" : " — هنوز منتشر نشده"}
                  </option>
                ))}
              </select>
              {value.featuredIds[i] &&
                posts.some(
                  (p) => p.id === value.featuredIds[i] && !p.published,
                ) && (
                  <p className="text-xs leading-6 text-orange-600">
                    این مقاله هنوز منتشر نشده است؛ ابتدا آن را از ویرایشگر منتشر
                    کنید.
                  </p>
                )}
            </label>
          ))}
        </section>
        <section className="space-y-4 rounded-2xl border border-border bg-card p-6">
          <h2 className="font-bold">شبکه‌های اجتماعی</h2>
          {value.socials.map((social, i) => (
            <div
              key={i}
              className="space-y-3 rounded-xl border border-border p-4"
            >
              <label className="block text-xs">
                عنوان
                <input
                  value={social.label}
                  onChange={(e) =>
                    setValue({
                      ...value,
                      socials: value.socials.map((s, j) =>
                        i === j ? { ...s, label: e.target.value } : s,
                      ),
                    })
                  }
                />
              </label>
              <label className="block text-xs">
                نشانی
                <input
                  dir="ltr"
                  value={social.url}
                  onChange={(e) =>
                    setValue({
                      ...value,
                      socials: value.socials.map((s, j) =>
                        i === j ? { ...s, url: e.target.value } : s,
                      ),
                    })
                  }
                />
              </label>
              <button
                type="button"
                className="text-xs text-destructive"
                onClick={() =>
                  setValue({
                    ...value,
                    socials: value.socials.filter((_, j) => i !== j),
                  })
                }
              >
                حذف پیوند
              </button>
            </div>
          ))}
          <button
            type="button"
            className="admin-secondary"
            disabled={value.socials.length >= 8}
            onClick={() =>
              setValue({
                ...value,
                socials: [...value.socials, { label: "", url: "" }],
              })
            }
          >
            افزودن پیوند
          </button>
        </section>
      </div>
    </ActionForm>
  );
}
