"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import {
  ArrowUp,
  ArrowDown,
  Plus,
  Trash2,
  GripVertical,
  Eye,
  Image,
  BookOpen,
  PanelsTopLeft,
  Link2,
  ShieldCheck,
  FileText,
  Tags,
} from "lucide-react";
import type { SiteContent } from "@/types/site-content";
import { MENTOR_PREPARE, MENTOR_READY } from "@/lib/mentor/events";
import ActionForm from "@/components/admin/ActionForm";
import { Field } from "@/components/admin/AdminUI";
import MediaUpload from "@/components/admin/MediaUpload";
import { saveSiteContent } from "@/app/admin/content-actions";
type Scope =
  | "sections"
  | "hero"
  | "promos"
  | "brands"
  | "trust"
  | "navigation"
  | "articles"
  | "pages"
  | "faqs";
const tabs = [
  { id: "sections", label: "چیدمان صفحه", icon: PanelsTopLeft },
  { id: "hero", label: "اسلایدر اصلی", icon: Image },
  { id: "promos", label: "بنرهای تبلیغاتی", icon: Image },
  { id: "brands", label: "برندها", icon: Tags },
  { id: "trust", label: "مزایای خرید", icon: ShieldCheck },
  { id: "navigation", label: "پیوندهای سایت", icon: Link2 },
  { id: "articles", label: "وبلاگ", icon: BookOpen },
  { id: "pages", label: "صفحات", icon: FileText },
  { id: "faqs", label: "پرسش‌های متداول", icon: BookOpen },
] as const;
export default function ContentEditor({ content }: { content: SiteContent }) {
  const [tab, setTab] = useState<Scope>("sections");
  useEffect(() => {
    const prepare = (event: Event) => {
      const requested = (event as CustomEvent<{ tab: string }>).detail.tab;
      if (tabs.some((item) => item.id === requested)) setTab(requested as Scope);
    };
    window.addEventListener(MENTOR_PREPARE, prepare);
    window.dispatchEvent(new Event(MENTOR_READY));
    return () => window.removeEventListener(MENTOR_PREPARE, prepare);
  }, []);
  return (
    <div>
      <div
        className="mb-5 flex gap-2 overflow-x-auto pb-2"
        role="tablist"
        aria-label="بخش‌های محتوا"
      >
        {tabs.map(({ id, label, icon: Icon }) => (
          <button
            type="button"
            key={id}
            role="tab"
            id={`tab-${id}`}
            tabIndex={tab === id ? 0 : -1}
            onKeyDown={(event) => {
              const index = tabs.findIndex((item) => item.id === id);
              const next =
                event.key === "ArrowLeft"
                  ? (index + 1) % tabs.length
                  : event.key === "ArrowRight"
                    ? (index - 1 + tabs.length) % tabs.length
                    : event.key === "Home"
                      ? 0
                      : event.key === "End"
                        ? tabs.length - 1
                        : null;
              if (next !== null) {
                event.preventDefault();
                setTab(tabs[next].id);
                document.getElementById(`tab-${tabs[next].id}`)?.focus();
              }
            }}
            aria-selected={tab === id}
            aria-controls={`panel-${id}`}
            onClick={() => setTab(id)}
            className={`flex min-h-11 shrink-0 items-center gap-2 rounded-xl px-4 text-xs font-bold ${tab === id ? "bg-primary text-white" : "border border-border bg-card text-muted-foreground"}`}
          >
            <Icon className="size-4" />
            {label}
          </button>
        ))}
      </div>
      {tabs.map((t) => (
        <div
          key={t.id}
          role="tabpanel"
          hidden={tab !== t.id}
          id={`panel-${t.id}`}
          aria-labelledby={`tab-${t.id}`}
        >
          {t.id === "brands" ? <div className="admin-panel"><p className="mb-4">تصاویر، دسته‌بندی‌ها و برندهای صفحه اصلی در بخش برندها مدیریت می‌شوند.</p><Link className="admin-button" href="/admin/brands">مدیریت برندها</Link></div> : t.id === "articles" ? <div className="rounded-2xl border border-border bg-card p-6"><p className="mb-4">مقاله‌ها، دسته‌بندی‌ها و دیدگاه‌ها در بخش وبلاگ مدیریت می‌شوند.</p><Link className="admin-button" href="/admin/blog">مدیریت وبلاگ</Link></div> : <SectionEditor scope={t.id} initial={content} />}
        </div>
      ))}
    </div>
  );
}
function SectionEditor({
  scope,
  initial,
}: {
  scope: Scope;
  initial: SiteContent;
}) {
  const [content, setContent] = useState(initial);
  const rows = content[scope];
  function patch(index: number, key: string, value: unknown) {
    setContent((c) => ({
      ...c,
      [scope]: c[scope].map((row, i) =>
        i === index ? { ...row, [key]: value } : row,
      ),
    }));
  }
  function move(index: number, delta: number) {
    setContent((c) => {
      const next = [...c[scope]];
      [next[index], next[index + delta]] = [next[index + delta], next[index]];
      return { ...c, [scope]: next };
    });
  }
  function remove(index: number) {
    if (
      window.confirm(
        "این مورد از فهرست حذف شود؟ برای اعمال نهایی، تغییرات را ذخیره کنید.",
      )
    )
      setContent((c) => ({
        ...c,
        [scope]: c[scope].filter((_, i) => i !== index),
      }));
  }
  function add() {
    const templates = {
      hero: {
        id: crypto.randomUUID(),
        title: "",
        subtitle: "",
        badge: "",
        cta: "مشاهده محصولات",
        href: "/products",
        image: "",
      },
      promos: {
        id: crypto.randomUUID(),
        title: "",
        subtitle: "",
        badge: "",
        cta: "مشاهده محصولات",
        href: "/products",
        image: "",
      },
      brands: { name: "", image: "", href: "/products" },
      trust: { title: "", description: "" },
      navigation: { label: "", href: "/" },
      articles: {
        slug: "",
        title: "",
        summary: "",
        published: false,
        sections: [{ title: "", text: "" }],
      },
      pages: { slug: "", title: "", text: "", published: false },
      sections: null,
      faqs: { question: "", answer: "" },
    };
    if (scope !== "sections")
      setContent((c) => ({ ...c, [scope]: [...c[scope], templates[scope]] }));
  }
  return (
    <ActionForm mentorId={`content-${scope}`} action={saveSiteContent} label="ذخیره و انتشار تغییرات">
      <input type="hidden" name="scope" value={scope} />
      <input type="hidden" name="payload" value={JSON.stringify(rows)} />
      <div className="rounded-xl border border-primary/15 bg-primary/5 p-4 text-xs leading-6 text-muted-foreground">
        تغییرات این بخش پس از ذخیره در سایت اعمال می‌شوند. با فلش‌ها ترتیب نمایش
        را تغییر دهید.
        {scope === "pages" &&
          " صفحات منتشرشده با نشانی /نامک در دسترس هستند؛ پیوند آن‌ها را در بخش پیوندهای سایت اضافه کنید."}
        {scope === "pages" && <p className="mt-2">صفحه «about» قالب اختصاصی درباره ما دارد. عنوان آن، تیتر صفحه است؛ پاراگراف اول متن در معرفی صفحه و پیش‌نمایش خانه نمایش داده می‌شود و پاراگراف‌های بعدی داستان فروشگاه هستند. پاراگراف‌ها را با یک خط خالی جدا کنید. برای پنهان کردن صفحه، انتشار آن را غیرفعال کنید؛ حذف یا تغییر نامک، معرفی پیش‌فرض را برمی‌گرداند.</p>}
        {scope === "sections" && <p className="mt-2">بخش «کمی نزدیک‌تر به لپ ایران» پیش‌نمایش درباره ماست؛ می‌توانید جای آن را تغییر دهید یا نمایش آن را غیرفعال کنید.</p>}
      </div>
      <div className="space-y-4">
        {rows.map((row, index) => {
          const record = row as unknown as Record<string, unknown>;
          const field = (
            key: string,
            label: string,
            multiline = false,
            optional = false,
          ) => (
            <Field label={label}>
              {multiline ? (
                <textarea
                  value={String(record[key] ?? "")}
                  required={!optional}
                  onChange={(e) => patch(index, key, e.target.value)}
                  rows={key === "text" ? 7 : 3}
                />
              ) : (
                <input
                  value={String(record[key] ?? "")}
                  required={!optional}
                  dir={["href", "slug"].includes(key) ? "ltr" : undefined}
                  onChange={(e) => patch(index, key, e.target.value)}
                />
              )}
            </Field>
          );
          return (
            <div className="admin-panel" key={index}>
              <div className="mb-4 flex items-center gap-2 border-b border-border pb-3">
                <GripVertical className="size-4 text-muted-foreground" />
                <span className="flex-1 text-sm font-bold">
                  {String(
                    record.title ||
                      record.name ||
                      record.label ||
                      record.question ||
                      `مورد ${(index + 1).toLocaleString("fa-IR")}`,
                  )}
                </span>
                <button
                  type="button"
                  className="rounded-lg p-2 hover:bg-muted"
                  aria-label="انتقال به بالا"
                  disabled={index === 0}
                  onClick={() => move(index, -1)}
                >
                  <ArrowUp className="size-4" />
                </button>
                <button
                  type="button"
                  className="rounded-lg p-2 hover:bg-muted"
                  aria-label="انتقال به پایین"
                  disabled={index === rows.length - 1}
                  onClick={() => move(index, 1)}
                >
                  <ArrowDown className="size-4" />
                </button>
                {scope !== "sections" && (
                  <button
                    type="button"
                    className="rounded-lg p-2 text-destructive hover:bg-muted"
                    aria-label="حذف مورد"
                    onClick={() => remove(index)}
                  >
                    <Trash2 className="size-4" />
                  </button>
                )}
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                {scope === "sections" && (
                  <>
                    {field("title", "عنوان بخش")}
                    <label className="flex items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        checked={Boolean(record.visible)}
                        onChange={(e) =>
                          patch(index, "visible", e.target.checked)
                        }
                      />
                      <Eye className="size-4" />
                      نمایش در صفحه اصلی
                    </label>
                    {["popular", "bestsellers", "deals"].includes(
                      String(record.id),
                    ) && (
                      <Field label="تعداد محصولات">
                        <input
                          type="number"
                          min={1}
                          max={20}
                          value={Number(record.limit)}
                          onChange={(e) =>
                            patch(index, "limit", Number(e.target.value))
                          }
                        />
                      </Field>
                    )}
                  </>
                )}
                {(scope === "hero" || scope === "promos") && (
                  <>
                    {field("title", "عنوان")}
                    {field("subtitle", "توضیح", false, true)}
                    {field("badge", "برچسب", false, true)}
                    {field("cta", "متن دکمه")}
                    {field("href", "پیوند مقصد")}
                    <div className="sm:col-span-2">
                      <MediaUpload
                        value={String(record.image)}
                        onChange={(url) => patch(index, "image", url)}
                      />
                    </div>
                  </>
                )}
                {scope === "brands" && (
                  <>
                    {field("name", "نام برند")}
                    {field("href", "پیوند محصولات برند")}
                    <div className="sm:col-span-2">
                      <MediaUpload
                        value={String(record.image)}
                        onChange={(url) => patch(index, "image", url)}
                      />
                    </div>
                  </>
                )}
                {scope === "faqs" && (
                  <>
                    {field("question", "پرسش")}
                    <div className="sm:col-span-2">
                      {field("answer", "پاسخ", true)}
                    </div>
                  </>
                )}
                {scope === "trust" && (
                  <>
                    {field("title", "عنوان")}
                    {field("description", "توضیح")}
                  </>
                )}
                {scope === "navigation" && (
                  <>
                    {field("label", "عنوان پیوند")}
                    {field("href", "مقصد پیوند")}
                  </>
                )}
                {(scope === "articles" || scope === "pages") && (
                  <>
                    {field("title", "عنوان")}
                    {field("slug", "نامک")}
                    <label className="flex items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        checked={Boolean(record.published)}
                        onChange={(e) =>
                          patch(index, "published", e.target.checked)
                        }
                      />
                      منتشر شود
                    </label>
                    {scope === "pages" ? (
                      <div className="sm:col-span-2">
                        {field("text", "متن صفحه", true)}
                      </div>
                    ) : (
                      <>
                        <div className="sm:col-span-2">
                          {field("summary", "خلاصه مقاله", true)}
                        </div>
                        <div className="space-y-4 sm:col-span-2">
                          {content.articles[index].sections.map((s, j) => (
                            <div
                              key={j}
                              className="space-y-3 rounded-xl bg-background p-4"
                            >
                              <Field label="عنوان بخش">
                                <input
                                  required
                                  value={s.title}
                                  onChange={(e) =>
                                    patch(
                                      index,
                                      "sections",
                                      content.articles[index].sections.map(
                                        (v, k) =>
                                          k === j
                                            ? { ...v, title: e.target.value }
                                            : v,
                                      ),
                                    )
                                  }
                                />
                              </Field>
                              <Field label="متن بخش">
                                <textarea
                                  required
                                  rows={5}
                                  value={s.text}
                                  onChange={(e) =>
                                    patch(
                                      index,
                                      "sections",
                                      content.articles[index].sections.map(
                                        (v, k) =>
                                          k === j
                                            ? { ...v, text: e.target.value }
                                            : v,
                                      ),
                                    )
                                  }
                                />
                              </Field>
                              <button
                                type="button"
                                className="text-xs text-destructive"
                                onClick={() =>
                                  patch(
                                    index,
                                    "sections",
                                    content.articles[index].sections.filter(
                                      (_, k) => k !== j,
                                    ),
                                  )
                                }
                              >
                                حذف بخش
                              </button>
                            </div>
                          ))}
                          <button
                            type="button"
                            className="admin-secondary"
                            onClick={() =>
                              patch(index, "sections", [
                                ...content.articles[index].sections,
                                { title: "", text: "" },
                              ])
                            }
                          >
                            افزودن بخش مقاله
                          </button>
                        </div>
                      </>
                    )}
                  </>
                )}
              </div>
            </div>
          );
        })}
      </div>
      {scope !== "sections" && (
        <button
          type="button"
          onClick={add}
          className="admin-secondary w-full border-dashed text-primary"
        >
          <Plus className="size-4" />
          افزودن مورد جدید
        </button>
      )}
    </ActionForm>
  );
}
