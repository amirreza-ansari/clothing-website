import { notFound } from "next/navigation";
import BlogNav from "@/components/admin/blog/BlogNav";
import PostEditor from "@/components/admin/blog/PostEditor";
import { findAdminPost, getBlogCategories } from "@/lib/blog/data";
import { generationReview } from "@/lib/blog/generation";
export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const [post, categories] = await Promise.all([
    findAdminPost((await params).id),
    getBlogCategories(),
  ]);
  if (!post) notFound();
  const review = await generationReview(post.id);
  return (
    <>
      <BlogNav />
      <h1 data-mentor="page-heading" className="mb-6 text-2xl font-black">ویرایش مقاله</h1>
      {review && (
        <aside className="mb-6 space-y-3 rounded-2xl border border-primary/30 bg-primary/5 p-5 text-sm leading-7" aria-label="بازبینی مقاله هوش مصنوعی">
          <h2 className="font-bold">بازبینی مقاله هوش مصنوعی</h2>
          <p>این مقاله با کمک هوش مصنوعی نوشته شده است. جستجوی خودکار وب انجام نشده؛ اطلاعات محصول و متن منابع واردشده مبنای نگارش بوده‌اند. پیش از انتشار، ادعاها، مشخصات و منابع را بررسی کنید.</p>
          {review.productChanged && <p role="alert" className="font-bold text-destructive">محصول پس از ساخت مقاله تغییر کرده یا حذف شده است؛ متن مقاله را با اطلاعات فعلی تطبیق دهید.</p>}
          {review.warnings.length > 0 && <ul className="list-disc space-y-1 pr-5">{review.warnings.map((warning, i) => <li key={i}>{warning}</li>)}</ul>}
          <details>
            <summary className="cursor-pointer font-bold">منابع و یادداشت‌های نگارش</summary>
            <div className="mt-3 space-y-4">
              <p>مدل نگارش: <bdi>{review.model}</bdi></p>
              {review.notes && <p className="whitespace-pre-wrap">{review.notes}</p>}
              {!review.sources.length && <p>منبع بیرونی ارائه نشده است؛ مقاله تنها بر پایه اطلاعات محصول نوشته شده است.</p>}
              {review.sources.map((source, i) => <section key={i}>
                <a href={source.url} target="_blank" rel="noopener noreferrer" className="font-bold text-primary underline">{source.title}</a>
                <p className="mt-2 whitespace-pre-wrap">{source.excerpt}</p>
              </section>)}
            </div>
          </details>
        </aside>
      )}
      <PostEditor key={post.id} post={post} categories={categories} />
    </>
  );
}
