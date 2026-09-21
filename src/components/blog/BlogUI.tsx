import Link from "next/link";
import {
  ArrowLeft,
  CalendarDays,
  MessageCircle,
  Clock3,
  ArrowUpLeft,
  BookOpen,
} from "lucide-react";
import type { BlogPost, BlogSettings } from "@/types/blog";
import { dateLabel, readingTime } from "@/lib/blog/content";
import BlogImage from "./BlogImage";
export function SectionTitle({
  children,
  label,
}: {
  children: React.ReactNode;
  label?: string;
}) {
  return (
    <div className="mb-6 flex items-center justify-between gap-4">
      <h2 className="flex items-center gap-3 text-xl font-black">
        <span className="h-6 w-1 rounded-full bg-orange-500" />
        {children}
      </h2>
      {label && <span className="text-xs text-muted-foreground">{label}</span>}
    </div>
  );
}
export function PostMeta({
  post,
  light = false,
}: {
  post: BlogPost;
  light?: boolean;
}) {
  return (
    <div
      className={`flex flex-wrap items-center gap-x-4 gap-y-2 text-[11px] ${light ? "text-white/80" : "text-muted-foreground"}`}
    >
      {post.publishAt && (
        <span className="inline-flex items-center gap-1.5">
          <CalendarDays size={13} />
          {dateLabel(post.publishAt)}
        </span>
      )}
      <span className="inline-flex items-center gap-1.5">
        <MessageCircle size={13} />
        {post.commentCount.toLocaleString("fa-IR")} دیدگاه
      </span>
      <span className="inline-flex items-center gap-1.5">
        <Clock3 size={13} />
        {readingTime(post.body).toLocaleString("fa-IR")} دقیقه
      </span>
    </div>
  );
}
export function FeaturedGrid({
  posts,
  title,
}: {
  posts: BlogPost[];
  title: string;
}) {
  if (!posts.length) return null;
  return (
    <section
      aria-label={title}
      className={`blog-featured blog-featured-${posts.length} mb-6 flex snap-x snap-mandatory gap-3 overflow-x-auto overscroll-x-contain pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:mb-10 sm:grid sm:gap-4 sm:overflow-visible`}
    >
      {posts.map((post, i) => (
        <Link
          key={post.id}
          href={`/blog/${post.slug}`}
          className="blog-feature group relative isolate min-h-56 w-[85%] shrink-0 snap-start overflow-hidden rounded-2xl sm:min-h-60 sm:w-auto sm:rounded-3xl bg-slate-900 text-white"
        >
          <BlogImage
            src={post.cover}
            alt={post.coverAlt || post.title}
            eager={i < 2}
            className="absolute inset-0 h-full w-full object-cover transition duration-700 group-hover:scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/95 via-slate-950/20 to-slate-950/5" />
          <div className="relative flex h-full flex-col justify-end p-4 sm:p-6">
            <span className="mb-auto w-fit rounded-full border border-white/20 bg-black/20 px-3 py-1 text-[10px] backdrop-blur">
              {title}
            </span>
            <div className="mt-10">
              <PostMeta post={post} light />
              <h2 className="mt-3 text-base font-bold leading-7 sm:text-lg sm:leading-8">{post.title}</h2>
            </div>
          </div>
        </Link>
      ))}
    </section>
  );
}
export function ArticleCard({
  post,
  category,
}: {
  post: BlogPost;
  category?: string;
}) {
  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-border/70 bg-card transition hover:border-primary/30 hover:shadow-lg hover:shadow-primary/5 sm:flex-row">
      <Link
        href={`/blog/${post.slug}`}
        className="block shrink-0 overflow-hidden sm:m-4 sm:ml-0 sm:w-36 sm:rounded-xl"
      >
        <BlogImage
          src={post.cover}
          alt={post.coverAlt || post.title}
          className="h-40 w-full object-cover transition duration-500 group-hover:scale-105 sm:h-full sm:min-h-40"
        />
      </Link>
      <div className="flex min-w-0 flex-1 flex-col p-4 sm:p-5">
        <span className="mb-3 w-fit rounded-md bg-primary/8 px-2 py-1 text-[10px] font-bold text-primary">
          {category || "راهنمای خرید"}
        </span>
        <h3 className="text-sm font-bold leading-7">
          <Link href={`/blog/${post.slug}`}>{post.title}</Link>
        </h3>
        <p className="mt-2 line-clamp-2 text-xs leading-6 text-muted-foreground">
          {post.summary}
        </p>
        <div className="mt-auto flex items-center justify-between gap-2 pt-5 text-[11px]">
          <span className="text-muted-foreground">
            {readingTime(post.body).toLocaleString("fa-IR")} دقیقه مطالعه
          </span>
          <Link
            href={`/blog/${post.slug}`}
            className="inline-flex items-center gap-2 font-bold text-primary"
            aria-label={`ادامه مطلب: ${post.title}`}
          >
            ادامه مطلب
            <ArrowLeft size={14} />
          </Link>
        </div>
      </div>
    </article>
  );
}
export function BlogSidebar({
  posts,
  settings,
}: {
  posts: BlogPost[];
  settings: BlogSettings;
}) {
  return (
    <aside className="space-y-6">
      {settings.sidebarOrder.map((section) =>
        section === "popular" && settings.popularVisible && posts.length ? (
          <section
            key={section}
            className="rounded-3xl border border-primary/10 bg-primary/[.035] p-5"
          >
            <SectionTitle>{settings.popularTitle}</SectionTitle>
            <div className="space-y-5">
              {posts.map((p) => (
                <article key={p.id} className="flex gap-3">
                  <Link href={`/blog/${p.slug}`} className="shrink-0">
                    <BlogImage
                      src={p.cover}
                      alt={p.coverAlt || p.title}
                      className="size-20 rounded-xl object-cover"
                    />
                  </Link>
                  <div className="flex flex-col justify-center">
                    <Link
                      href={`/blog/${p.slug}`}
                      className="text-xs font-bold leading-6 hover:text-primary"
                    >
                      {p.title}
                    </Link>
                    <span className="mt-2 flex items-center gap-1 text-[10px] text-muted-foreground">
                      <MessageCircle size={12} />
                      {p.commentCount.toLocaleString("fa-IR")} دیدگاه
                    </span>
                  </div>
                </article>
              ))}
            </div>
          </section>
        ) : section === "social" &&
          settings.socialVisible &&
          settings.socials.length ? (
          <section
            key={section}
            className="rounded-3xl border border-border bg-card p-5"
          >
            <SectionTitle>{settings.socialTitle}</SectionTitle>
            <div className="space-y-3">
              {settings.socials.map((s, i) => (
                <a
                  key={s.url}
                  href={s.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`flex items-center justify-between rounded-xl px-4 py-4 text-sm font-bold text-white ${i % 2 ? "bg-sky-500" : "bg-gradient-to-l from-primary to-indigo-500"}`}
                >
                  {s.label}
                  <ArrowUpLeft size={18} />
                </a>
              ))}
            </div>
          </section>
        ) : null,
      )}
    </aside>
  );
}
export function EmptyBlog() {
  return (
    <div className="rounded-3xl border border-dashed border-border p-14 text-center">
      <BookOpen className="mx-auto mb-4 size-10 text-primary/50" />
      <h2 className="font-bold">مقاله‌ای پیدا نشد</h2>
      <p className="mt-3 text-sm text-muted-foreground">
        عبارت جستجو یا فیلترها را تغییر دهید.
      </p>
      <Link href="/blog" className="mt-5 inline-block text-sm text-primary">
        همه مقالات
      </Link>
    </div>
  );
}
export function Pagination({
  page,
  pages,
  href,
}: {
  page: number;
  pages: number;
  href: (page: number) => string;
}) {
  if (pages < 2) return null;
  const numbers = [
    ...new Set([
      1,
      ...Array.from({ length: 5 }, (_, i) => page - 2 + i).filter(
        (n) => n > 1 && n < pages,
      ),
      pages,
    ]),
  ];
  return (
    <nav
      aria-label="صفحه‌بندی"
      className="mt-8 flex flex-wrap justify-center gap-2"
    >
      {page > 1 && (
        <Link className="blog-page-link" href={href(page - 1)}>
          قبلی
        </Link>
      )}
      {numbers.map((n, i) => (
        <span key={n} className="flex gap-2">
          {i > 0 && n - numbers[i - 1] > 1 && <span className="p-3">…</span>}
          <Link
            className={`blog-page-link ${n === page ? "bg-primary text-white" : ""}`}
            href={href(n)}
            aria-current={n === page ? "page" : undefined}
          >
            {n.toLocaleString("fa-IR")}
          </Link>
        </span>
      ))}
      {page < pages && (
        <Link className="blog-page-link" href={href(page + 1)}>
          بعدی
        </Link>
      )}
    </nav>
  );
}
