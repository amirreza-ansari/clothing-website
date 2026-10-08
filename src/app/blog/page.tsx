import { notFound } from "next/navigation";
import { listingPolicy, pageMetadata, searchValues, validPage, paginatedTitle } from "@/lib/seo";
import type { Metadata } from "next";
import Link from "next/link";
import { Search, ArrowLeft, BookOpen } from "lucide-react";
import Navbar from "@/components/landing/Navbar";
import Footer from "@/components/landing/Footer";
import {
  ArticleCard,
  BlogSidebar,
  EmptyBlog,
  FeaturedGrid,
  Pagination,
  SectionTitle,
} from "@/components/blog/BlogUI";
import {
  featuredPosts,
  getBlogCategories,
  getBlogSettings,
  listPosts,
  popularPosts,
} from "@/lib/blog/data";
export const dynamic = "force-dynamic";
export async function generateMetadata({ searchParams }: PageProps<"/blog">): Promise<Metadata> {
  const s = await getBlogSettings();
  const sp = searchValues(await searchParams);
  const page = validPage(sp);
  if (page === null) notFound();
  return pageMetadata({ title: paginatedTitle(`${s.title} | لپ ایران`, page), description: s.description, ...listingPolicy("/blog", sp) });
}
export default async function BlogPage({ searchParams }: PageProps<"/blog">) {
  const params = await searchParams;
  const requestedPage = validPage(searchValues(params));
  if (requestedPage === null) notFound();
  const value = (key: string) =>
    typeof params[key] === "string" ? (params[key] as string) : "";
  const q = value("q").slice(0, 150),
    category = value("category"),
    tag = value("tag");
  const [settings, categories] = await Promise.all([
    getBlogSettings(),
    getBlogCategories(),
  ]);
  const categoryId =
    categories.find((c) => c.slug === category)?.id ??
    (category ? "missing" : "");
  const [result, featured, popular] = await Promise.all([
    listPosts({
      q,
      category: categoryId,
      tag,
      page: requestedPage,
      limit: settings.pageSize,
    }),
    featuredPosts(settings),
    popularPosts(settings.sidebarLimit),
  ]);
  if (requestedPage > Math.max(1, result.pages)) notFound();
  const filtered = Boolean(q || category || tag);
  const all = value("all") === "1" || Number(value("page")) > 1;
  const showLatest = settings.latestVisible || filtered || all;
  function pageHref(page: number) {
    const p = new URLSearchParams();
    if (q) p.set("q", q);
    if (category) p.set("category", category);
    if (tag) p.set("tag", tag);
    if (all && page === 1) p.set("all", "1");
    if (page > 1) p.set("page", String(page));
    return `/blog?${p}`;
  }
  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="mx-auto max-w-[1440px] px-4 py-5 sm:px-8 lg:py-10">
        <nav
          aria-label="مسیر صفحه"
          className="mb-5 rounded-xl sm:mb-8 border border-border/60 bg-muted/40 px-5 py-3 text-xs text-muted-foreground"
        >
          <Link href="/">خانه</Link>
          <span className="mx-3">/</span>
          <span className="text-foreground">{settings.title}</span>
        </nav>
        <header className="mb-5 flex flex-col justify-between gap-4 sm:mb-8 sm:gap-6 md:flex-row md:items-end">
          <div>
            <p className="mb-3 flex items-center gap-2 text-xs font-bold text-primary">
              <BookOpen size={16} />
              {settings.eyebrow}
            </p>
            <h1 className="text-2xl font-black sm:text-4xl">
              {settings.title}
              <span className="text-orange-500">.</span>
            </h1>
            <p className="mt-4 max-w-2xl text-sm leading-7 text-muted-foreground">
              {settings.description}
            </p>
          </div>
          <Link
            href={settings.browseUrl}
            className="inline-flex shrink-0 items-center gap-2 text-xs font-bold text-primary"
          >
            {settings.browseLabel}
            <ArrowLeft size={15} />
          </Link>
        </header>
        {!filtered && !all && result.page === 1 && settings.featuredVisible && (
          <FeaturedGrid posts={featured} title={settings.featuredTitle} />
        )}
        <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_300px]">
          <section className="min-w-0">
            {showLatest && (
              <SectionTitle
                label={`${result.total.toLocaleString("fa-IR")} مقاله`}
              >
                {filtered
                  ? "نتایج جستجو"
                  : all
                    ? "همه مقالات"
                    : settings.latestTitle}
              </SectionTitle>
            )}
            <form className="mb-5 flex flex-wrap gap-3" action="/blog">
              <div className="relative min-w-48 flex-1">
                <Search className="absolute right-4 top-3.5 size-4 text-muted-foreground" />
                <input
                  className="h-11 w-full rounded-xl border border-border bg-card pr-11 pl-4 text-sm"
                  name="q"
                  defaultValue={q}
                  placeholder="دنبال چه موضوعی هستید؟"
                  aria-label="جستجوی مقالات"
                  maxLength={150}
                />
              </div>
              <select
                name="category"
                defaultValue={category}
                aria-label="دسته‌بندی مقالات"
                className="rounded-xl border border-border bg-card px-4 text-xs"
              >
                <option value="">همه دسته‌ها</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.slug}>
                    {c.name}
                  </option>
                ))}
              </select>
              {tag && <input type="hidden" name="tag" value={tag} />}
              <input type="hidden" name="all" value="1" />
              <button className="admin-button">جستجو</button>
            </form>
            {!showLatest && (
              <Link href="/blog?all=1" className="admin-secondary mb-5">
                همه مقالات
              </Link>
            )}
            {filtered && (
              <div className="mb-5 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                <span>{tag ? `برچسب: ${tag}` : "فیلتر فعال"}</span>
                <Link href="/blog" className="text-primary">
                  حذف فیلترها
                </Link>
              </div>
            )}
            {showLatest &&
              (result.posts.length ? (
                <div className="grid gap-4 xl:grid-cols-2">
                  {result.posts.map((post) => (
                    <ArticleCard
                      key={post.id}
                      post={post}
                      category={
                        categories.find((c) => c.id === post.categoryId)?.name
                      }
                    />
                  ))}
                </div>
              ) : (
                <EmptyBlog />
              ))}
            {showLatest && (
              <Pagination
                page={result.page}
                pages={result.pages}
                href={pageHref}
              />
            )}
          </section>
          <BlogSidebar posts={popular} settings={settings} />
        </div>
      </main>
      <Footer />
    </div>
  );
}
