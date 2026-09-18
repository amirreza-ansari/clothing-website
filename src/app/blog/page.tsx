import type { Metadata } from "next";
import Link from "next/link";
import ContentPage from "@/components/content/ContentPage";
import { articles } from "@/data/articles";

export const metadata: Metadata = { title: "راهنمای خرید | لامرد لپ‌تاپ", description: "راهنمای انتخاب، مقایسه و دریافت لپ‌تاپ." };
export default function BlogPage() {
  return <ContentPage title="مجله و راهنمای خرید" description="راهنماهای کاربردی برای انتخاب آگاهانه، مقایسه مشخصات و آماده‌سازی سفارش.">
    <div className="grid gap-6 md:grid-cols-3">{articles.map(article => <article key={article.slug} className="rounded-2xl border border-border bg-card p-6">
      <h2 className="text-lg font-bold leading-8"><Link href={`/blog/${article.slug}`} className="hover:text-primary">{article.title}</Link></h2>
      <p className="my-4 text-sm leading-8 text-muted-foreground">{article.summary}</p>
      <Link href={`/blog/${article.slug}`} className="text-sm font-bold text-primary" aria-label={`مطالعه: ${article.title}`}>مطالعه راهنما</Link>
    </article>)}</div>
  </ContentPage>;
}
