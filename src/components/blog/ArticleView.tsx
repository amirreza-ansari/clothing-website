import Link from "next/link";
import { UserRound, ArrowRight, ArrowLeft } from "lucide-react";
import type { BlogCategory, BlogPost, BlogSettings } from "@/types/blog";
import BlogImage from "./BlogImage";
import ArticleBody, { headings } from "./ArticleBody";
import { ArticleCard, BlogSidebar, PostMeta, SectionTitle } from "./BlogUI";
import ShareArticle from "./ShareArticle";
export default function ArticleView({
  post,
  categories,
  settings,
  popular,
  related = [],
  previous,
  next,
  children,
  preview = false,
}: {
  post: BlogPost;
  categories: BlogCategory[];
  settings: BlogSettings;
  popular: BlogPost[];
  related?: BlogPost[];
  previous?: BlogPost | null;
  next?: BlogPost | null;
  children?: React.ReactNode;
  preview?: boolean;
}) {
  const category = categories.find((c) => c.id === post.categoryId),
    toc = headings(post.body);
  return (
    <>
      <nav
        aria-label="مسیر صفحه"
        className="mb-7 flex flex-wrap gap-3 rounded-xl border border-border/60 bg-muted/40 p-4 text-xs text-muted-foreground"
      >
        <Link href="/">خانه</Link>
        <span>/</span>
        <Link href="/blog">وبلاگ</Link>
        <span>/</span>
        <span className="text-foreground">{post.title}</span>
      </nav>
      <header className="mb-8 grid overflow-hidden rounded-3xl border border-border bg-card md:grid-cols-2">
        <div className="flex flex-col justify-center p-6 sm:p-9">
          <div className="mb-4 flex items-center gap-3 text-xs font-bold text-primary">
            {category ? (
              <Link href={`/blog?category=${category.slug}`}>
                {category.name}
              </Link>
            ) : (
              "فناوری و راهنمای خرید"
            )}
          </div>
          <h1 className="text-2xl font-black leading-[1.8] lg:text-3xl">
            {post.title}
          </h1>
          <p className="mt-4 text-sm leading-8 text-muted-foreground">
            {post.summary}
          </p>
          <div className="mt-6">
            <PostMeta post={post} />
          </div>
          <span className="mt-5 flex items-center gap-2 text-xs">
            <UserRound size={15} className="text-primary" />
            {post.author}
          </span>
        </div>
        <BlogImage
          src={post.cover}
          alt={post.coverAlt || post.title}
          eager
          className="h-64 w-full object-cover md:h-full md:min-h-80"
        />
      </header>
      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_290px]">
        <article className="min-w-0 rounded-3xl border border-border/70 bg-card p-5 sm:p-9">
          {toc.length > 1 && (
            <details
              open
              className="mb-9 rounded-2xl border border-border bg-muted/35 p-5"
            >
              <summary className="cursor-pointer text-sm font-bold">
                در این مقاله می‌خوانید
              </summary>
              <ol className="mt-4 grid gap-3 sm:grid-cols-2">
                {toc.map((h, i) => (
                  <li key={h.id}>
                    <a
                      href={`#${h.id}`}
                      className="text-xs leading-6 text-muted-foreground hover:text-primary"
                    >
                      <span className="ml-2 text-primary">
                        {(i + 1).toLocaleString("fa-IR")}.
                      </span>
                      {h.text}
                    </a>
                  </li>
                ))}
              </ol>
            </details>
          )}
          <ArticleBody body={post.body} />
          {post.tags.length > 0 && (
            <div className="mt-9 flex flex-wrap gap-2">
              {post.tags.map((tag) => (
                <Link
                  href={`/blog?tag=${encodeURIComponent(tag)}`}
                  key={tag}
                  className="rounded-lg bg-muted px-3 py-2 text-xs text-muted-foreground"
                >
                  #{tag}
                </Link>
              ))}
            </div>
          )}
          <div className="mt-8 border-t border-border pt-6">
            <ShareArticle title={post.title} />
          </div>
          {post.authorBio && (
            <div className="mt-8 rounded-2xl bg-primary/5 p-5">
              <p className="font-bold">{post.author}</p>
              <p className="mt-2 text-sm leading-8 text-muted-foreground">
                {post.authorBio}
              </p>
            </div>
          )}
          {!preview && (previous || next) && (
            <nav
              aria-label="مقاله قبلی و بعدی"
              className="mt-8 grid gap-4 border-t border-border pt-6 sm:grid-cols-2"
            >
              {previous && (
                <Link
                  href={`/blog/${previous.slug}`}
                  className="rounded-xl bg-muted/50 p-4 text-xs leading-6"
                >
                  <span className="mb-2 flex items-center gap-2 text-primary">
                    <ArrowRight size={14} />
                    مقاله قبلی
                  </span>
                  {previous.title}
                </Link>
              )}
              {next && (
                <Link
                  href={`/blog/${next.slug}`}
                  className="rounded-xl bg-muted/50 p-4 text-xs leading-6"
                >
                  <span className="mb-2 flex items-center gap-2 text-primary">
                    مقاله بعدی
                    <ArrowLeft size={14} />
                  </span>
                  {next.title}
                </Link>
              )}
            </nav>
          )}
        </article>
        <BlogSidebar settings={settings} posts={popular} />
      </div>
      {related.length > 0 && (
        <section className="mt-12">
          <SectionTitle>{settings.relatedTitle}</SectionTitle>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {related.map((p) => (
              <ArticleCard
                key={p.id}
                post={p}
                category={categories.find((c) => c.id === p.categoryId)?.name}
              />
            ))}
          </div>
        </section>
      )}
      {children}
    </>
  );
}
