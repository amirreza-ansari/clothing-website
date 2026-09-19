"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import ActionForm, { type ActionResult } from "@/components/admin/ActionForm";
import MediaUpload from "@/components/admin/MediaUpload";
import RichEditor from "./RichEditor";
import { saveBlogPost } from "@/app/admin/blog-actions";
import { tehranInput } from "@/lib/blog/content";
import type { BlogCategory, BlogPost, BlogStatus } from "@/types/blog";
export default function PostEditor({
  post,
  categories,
}: {
  post?: BlogPost;
  categories: BlogCategory[];
}) {
  const router = useRouter();
  const [editorPanelOpen, setEditorPanelOpen] = useState(false);
  const [value, setValue] = useState({
    title: post?.title ?? "",
    slug: post?.slug ?? "",
    summary: post?.summary ?? "",
    body: post?.body ?? { type: "doc", content: [{ type: "paragraph" }] },
    cover: post?.cover ?? "",
    coverAlt: post?.coverAlt ?? "",
    author: post?.author ?? "تحریریه لامرد لپ‌تاپ",
    authorBio: post?.authorBio ?? "",
    categoryId: post?.categoryId ?? "",
    tags: post?.tags ?? [],
    status:
      post?.status === "scheduled" && new Date(post.publishAt) <= new Date()
        ? "published"
        : (post?.status ?? "draft"),
    publishAt: tehranInput(post?.publishAt ?? ""),
    seoTitle: post?.seoTitle ?? "",
    seoDescription: post?.seoDescription ?? "",
    commentsEnabled: post?.commentsEnabled ?? true,
  });
  const [baseline, setBaseline] = useState(JSON.stringify(value));
  const [version, setVersion] = useState(post?.updatedAt ?? "");
  const dirty = editorPanelOpen || JSON.stringify(value) !== baseline;
  useEffect(() => {
    if (!dirty) return;
    const before = (e: BeforeUnloadEvent) => {
      e.preventDefault();
    };
    const click = (e: MouseEvent) => {
      const a = (e.target as HTMLElement).closest("a");
      if (
        a &&
        a.target !== "_blank" &&
        !a.getAttribute("href")?.startsWith("#") &&
        !window.confirm("تغییرات ذخیره نشده‌اند. از صفحه خارج می‌شوید؟")
      ) {
        e.preventDefault();
        e.stopPropagation();
      }
    };
    window.addEventListener("beforeunload", before);
    document.addEventListener("click", click, true);
    return () => {
      window.removeEventListener("beforeunload", before);
      document.removeEventListener("click", click, true);
    };
  }, [dirty]);
  async function save(state: ActionResult, data: FormData) {
    const result = await saveBlogPost(state, data);
    if (result.id && !result.error) {
      const saved = {
        ...value,
        status: result.status ?? value.status,
        publishAt: tehranInput(result.publishAt ?? ""),
      };
      setValue(saved);
      setBaseline(JSON.stringify(saved));
      setVersion(result.version ?? version);
      if (!post) router.replace(`/admin/blog/${result.id}`);
    }
    return result;
  }
  function text(
    key:
      | "title"
      | "slug"
      | "summary"
      | "coverAlt"
      | "author"
      | "authorBio"
      | "seoTitle"
      | "seoDescription",
    label: string,
    multiline = false,
  ) {
    return (
      <label className="block space-y-2 text-xs font-bold">
        <span>{label}</span>
        {multiline ? (
          <textarea
            value={value[key]}
            onChange={(e) => setValue({ ...value, [key]: e.target.value })}
            rows={3}
          />
        ) : (
          <input
            value={value[key]}
            dir={key === "slug" ? "ltr" : undefined}
            onChange={(e) => setValue({ ...value, [key]: e.target.value })}
            required={["title", "slug", "author"].includes(key)}
          />
        )}
      </label>
    );
  }
  return (
    <ActionForm
      action={save}
      label="ذخیره مقاله"
      blocked={editorPanelOpen}
      blockedMessage="ابتدا تصویر یا پیوند را درج کنید یا پنجره را ببندید."
    >
      <input type="hidden" name="id" value={post?.id ?? ""} />
      <input type="hidden" name="version" value={version} />
      <input type="hidden" name="payload" value={JSON.stringify(value)} />
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0 space-y-5">
          {text("title", "عنوان مقاله")}
          {text("slug", "نامک (نشانی مقاله)")}
          {text("summary", "خلاصه مقاله", true)}
          <div>
            <p className="mb-3 text-xs font-bold">متن مقاله</p>
            <RichEditor
              onReady={(body) => {
                setValue((current) => ({ ...current, body }));
                setBaseline((initial) =>
                  JSON.stringify({ ...JSON.parse(initial), body }),
                );
              }}
              onPanelChange={setEditorPanelOpen}
              value={value.body}
              onChange={(body) => setValue((v) => ({ ...v, body }))}
            />
          </div>
          <details className="rounded-2xl border border-border bg-card p-5">
            <summary className="cursor-pointer font-bold">
              تنظیمات موتورهای جستجو
            </summary>
            <div className="mt-4 space-y-4">
              {text("seoTitle", "عنوان سئو (اختیاری)")}
              {text("seoDescription", "توضیحات سئو (اختیاری)", true)}
            </div>
          </details>
        </div>
        <div className="space-y-5">
          <section className="space-y-4 rounded-2xl border border-border bg-card p-5">
            <h2 className="font-bold">انتشار</h2>
            <label className="block space-y-2 text-xs">
              وضعیت
              <select
                value={value.status}
                onChange={(e) =>
                  setValue({ ...value, status: e.target.value as BlogStatus })
                }
              >
                <option value="draft">پیش‌نویس</option>
                <option value="published">منتشرشده</option>
                <option value="scheduled">انتشار زمان‌بندی‌شده</option>
                {value.status === "trash" && (
                  <option value="trash">زباله‌دان</option>
                )}
              </select>
            </label>
            <label className="block space-y-2 text-xs">
              زمان انتشار (تهران)
              <input
                type="datetime-local"
                dir="ltr"
                value={value.publishAt}
                onChange={(e) =>
                  setValue({ ...value, publishAt: e.target.value })
                }
                required={value.status === "scheduled"}
              />
            </label>
            <p className="text-[11px] leading-6 text-muted-foreground">
              تاریخ ورودی میلادی و ساعت به وقت تهران است؛ تاریخ‌ها در سایت شمسی
              نمایش داده می‌شوند. برای انتشار فوری، زمان را خالی بگذارید.
            </p>
            <label className="flex items-center gap-2 text-xs">
              <input
                type="checkbox"
                checked={value.commentsEnabled}
                onChange={(e) =>
                  setValue({ ...value, commentsEnabled: e.target.checked })
                }
              />
              امکان ارسال دیدگاه
            </label>
            {post && (
              <Link
                className="admin-secondary"
                href={`/admin/blog/preview/${post.id}`}
                target="_blank"
              >
                پیش‌نمایش نسخه ذخیره‌شده
              </Link>
            )}
            <p className="text-xs text-muted-foreground">
              {dirty ? "تغییرات ذخیره نشده" : "نسخه ذخیره‌شده"}
            </p>
          </section>
          <section className="space-y-4 rounded-2xl border border-border bg-card p-5">
            <h2 className="font-bold">تصویر شاخص</h2>
            <MediaUpload
              hint="حداکثر ۱۰ مگابایت · تصویر افقی برای جلد مقاله"
              value={value.cover}
              onChange={(cover) => setValue((v) => ({ ...v, cover }))}
            />
            {text("coverAlt", "متن جایگزین تصویر")}
          </section>
          <section className="space-y-4 rounded-2xl border border-border bg-card p-5">
            <label className="block space-y-2 text-xs">
              دسته‌بندی
              <select
                value={value.categoryId}
                onChange={(e) =>
                  setValue({ ...value, categoryId: e.target.value })
                }
              >
                <option value="">بدون دسته‌بندی</option>
                {categories.map((c) => (
                  <option value={c.id} key={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="block space-y-2 text-xs">
              برچسب‌ها (جداشده با ویرگول)
              <input
                defaultValue={value.tags.join("، ")}
                onChange={(e) =>
                  setValue({
                    ...value,
                    tags: e.target.value
                      .split(/[,،]/)
                      .map((t) => t.trim())
                      .filter(Boolean),
                  })
                }
              />
            </label>
            {text("author", "نام نویسنده")}
            {text("authorBio", "درباره نویسنده", true)}
          </section>
        </div>
      </div>
    </ActionForm>
  );
}
