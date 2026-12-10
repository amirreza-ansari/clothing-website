import Link from "next/link";
import { BadgeCheck, ArrowLeft, BookOpen, Plus, Star } from "lucide-react";
import { listPosts } from "@/lib/blog/data";
import { readingTime, dateLabel } from "@/lib/blog/content";
import { purchaseReviews } from "@/lib/catalog/home";
import { formatNumber } from "@/lib/format";
import { productPath } from "@/lib/urls";
import BlogImage from "@/components/blog/BlogImage";
import SectionHeading from "./SectionHeading";
import type { SiteContent } from "@/types/site-content";

export async function HomeJournal() {
  const { posts } = await listPosts({ limit: 3 });
  if (!posts.length) return null;
  return <section><SectionHeading label="مجله لپ ایران" title="راهنمای خرید و انتخاب هوشمندانه" href="/blog" action="همه نوشته‌ها"/>
    <div className="shop-editorial">{posts.map(post => <article key={post.id}><Link href={`/blog/${encodeURIComponent(post.slug)}`}>
      {post.cover ? <BlogImage src={post.cover} alt={post.coverAlt || ""} className="journal-cover"/> : <div className="journal-symbol"><BookOpen size={32}/></div>}
      <div className="journal-copy"><small>{post.publishAt && <time dateTime={post.publishAt}>{dateLabel(post.publishAt)} · </time>}{formatNumber(readingTime(post.body))} دقیقه مطالعه</small>
      <h3>{post.title}</h3><p>{post.summary}</p><span className="shop-text-link">خواندن راهنما <ArrowLeft size={15}/></span></div>
    </Link></article>)}</div></section>;
}
export async function HomeReviews() {
  const reviews = await purchaseReviews();
  if (!reviews.length) return null;
  return <section><SectionHeading label="از نگاه خریداران" title="تجربه خرید مشتریان لپ ایران"/><div className="shop-editorial">{reviews.map((review,index) => <article className="shop-review" key={index}>
    <span><BadgeCheck size={17}/> خریدار تأییدشده</span><blockquote>{review.comment}</blockquote><p><Star size={15}/> {formatNumber(review.rating)} از ۵ · {dateLabel(review.createdAt.toISOString())}</p>
    <Link className="shop-text-link" href={productPath(review.slug)}>{review.name}<ArrowLeft size={14}/></Link></article>)}</div></section>;
}
export function HomeFaq({ faqs }: { faqs: SiteContent["faqs"] }) {
  if (!faqs?.length) return null;
  return <section className="shop-faq"><div><span className="shop-kicker">پیش از خرید</span><h2>پرسش‌های متداول</h2><Link className="shop-text-link" href="/support">مرکز پشتیبانی <ArrowLeft size={15}/></Link></div>
    <div>{faqs.map(({question,answer}) => <details key={question}><summary>{question}<Plus size={17}/></summary><p>{answer}</p></details>)}</div></section>;
}
