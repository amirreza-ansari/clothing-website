import { decodePageSegment } from "@/lib/seo";
import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import Navbar from "@/components/landing/Navbar";
import Footer from "@/components/landing/Footer";
import ArticleView from "@/components/blog/ArticleView";
import CommentForm from "@/components/blog/CommentForm";
import { Pagination, SectionTitle } from "@/components/blog/BlogUI";
import {
  adjacentPosts,
  findPost,
  getBlogCategories,
  getBlogSettings,
  getComments,
  popularPosts,
  relatedPosts,
  siteOrigin,
} from "@/lib/blog/data";
import { dateLabel } from "@/lib/blog/content";
export const dynamic = "force-dynamic";
export async function generateMetadata({
  params,
}: PageProps<"/blog/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const post = await findPost(slug);
  if (!post) notFound();
  if (post.slug !== slug)
    permanentRedirect(`/blog/${encodeURIComponent(post.slug)}`);
  const title = post.seoTitle || post.title,
    description = post.seoDescription || post.summary,
    url = `${siteOrigin()}/blog/${encodeURIComponent(post.slug)}`,
    image = new URL(post.cover || "/images/hero/laptop-2026.png", siteOrigin())
      .href;
  return {
    title: `${title} | لپ ایران`,
    description,
    alternates: { canonical: url },
    openGraph: {
      type: "article",
      locale: "fa_IR",
      title,
      description,
      url,
      publishedTime: post.publishAt || undefined,
      modifiedTime: post.updatedAt || undefined,
      authors: [post.author],
      images: [{ url: image, alt: post.coverAlt || title }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [image],
    },
  };
}
export default async function ArticlePage({
  params,
  searchParams,
}: PageProps<"/blog/[slug]">) {
  const { slug: encodedSegment } = await params;
  const slug = decodePageSegment(encodedSegment);
  if (slug === null) notFound();
  const post = await findPost(slug);
  if (!post) notFound();
  if (post.slug !== slug)
    permanentRedirect(`/blog/${encodeURIComponent(post.slug)}`);
  const sp = await searchParams;
  const page = Math.max(
    1,
    Math.min(10000, Math.floor(Number(sp.commentsPage)) || 1),
  );
  const [settings, categories, comments, adjacent] = await Promise.all([
    getBlogSettings(),
    getBlogCategories(),
    getComments(post.id, page),
    adjacentPosts(post),
  ]);
  const [popular, related] = await Promise.all([
    popularPosts(settings.sidebarLimit),
    relatedPosts(post, settings.relatedLimit),
  ]);
  const json = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: post.summary,
    datePublished: post.publishAt || undefined,
    dateModified: post.updatedAt || undefined,
    image: new URL(post.cover || "/images/hero/laptop-2026.png", siteOrigin())
      .href,
    author: { "@type": "Person", name: post.author },
    mainEntityOfPage: `${siteOrigin()}/blog/${encodeURIComponent(post.slug)}`,
    inLanguage: "fa-IR",
  };
  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="mx-auto max-w-[1440px] px-4 py-8 sm:px-8">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(json).replace(/</g, "\\u003c"),
          }}
        />
        <ArticleView
          post={post}
          settings={settings}
          categories={categories}
          popular={popular}
          related={related}
          {...adjacent}
        >
          <section id="comments" className="mt-12 max-w-5xl">
            <SectionTitle
              label={`${comments.total.toLocaleString("fa-IR")} دیدگاه`}
            >
              گفتگو درباره این مقاله
            </SectionTitle>
            <div className="space-y-4">
              {comments.comments.map((comment) => (
                <article
                  key={comment.id}
                  className="rounded-2xl border border-border bg-card p-5"
                >
                  <div className="flex justify-between gap-4 text-xs">
                    <b>{comment.name}</b>
                    <time className="text-muted-foreground">
                      {dateLabel(comment.createdAt)}
                    </time>
                  </div>
                  <p className="mt-4 whitespace-pre-wrap text-sm leading-8">
                    {comment.text}
                  </p>
                  {comment.reply && (
                    <div className="mt-4 rounded-xl border-r-2 border-primary bg-primary/5 p-4">
                      <b className="text-xs text-primary">پاسخ لپ ایران</b>
                      <p className="mt-2 whitespace-pre-wrap text-sm leading-8">
                        {comment.reply}
                      </p>
                    </div>
                  )}
                </article>
              ))}
            </div>
            <Pagination
              page={page}
              pages={Math.ceil(comments.total / 20)}
              href={(n) => `/blog/${post.slug}?commentsPage=${n}#comments`}
            />
            {post.commentsEnabled ? (
              <CommentForm postId={post.id} />
            ) : (
              <p className="mt-5 text-sm text-muted-foreground">
                ارسال دیدگاه برای این مقاله بسته است.
              </p>
            )}
          </section>
        </ArticleView>
      </main>
      <Footer />
    </div>
  );
}
