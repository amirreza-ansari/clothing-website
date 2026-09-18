import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import ContentPage from "@/components/content/ContentPage";
import { getSiteContent } from "@/lib/site-content";

export const dynamic = "force-dynamic";
export async function generateMetadata({ params }: PageProps<"/blog/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const article = (await getSiteContent()).articles.find(item => item.slug === slug && item.published);
  return { title: article ? `${article.title} | لامرد لپ‌تاپ` : "راهنما یافت نشد", description: article?.summary };
}
export default async function ArticlePage({ params }: PageProps<"/blog/[slug]">) {
  const { slug } = await params;
  const article = (await getSiteContent()).articles.find(item => item.slug === slug && item.published);
  if (!article) notFound();
  return <ContentPage title={article.title} description={article.summary}>
    <article className="max-w-3xl space-y-8 rounded-2xl border border-border bg-card p-6 sm:p-8">{article.sections.map(section => <section key={section.title}>
      <h2 className="mb-3 text-xl font-bold">{section.title}</h2><p className="leading-9 text-muted-foreground">{section.text}</p>
    </section>)}</article>
    <div className="mt-8 flex flex-wrap gap-6 text-primary"><Link href="/blog">همه راهنماها</Link><Link href="/products">مشاهده محصولات</Link><Link href="/support">راهنمای پشتیبانی</Link></div>
  </ContentPage>;
}
