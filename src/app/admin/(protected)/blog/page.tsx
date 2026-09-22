import Link from "next/link";
import BlogNav from "@/components/admin/blog/BlogNav";
import ActionForm from "@/components/admin/ActionForm";
import { Pagination } from "@/components/blog/BlogUI";
import { listPosts, blogMigrated } from "@/lib/blog/data";
import { dateLabel, publicationMessage, publicPost } from "@/lib/blog/content";
import { changePostStatus } from "@/app/admin/blog-actions";
export const dynamic = "force-dynamic";
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const p = await searchParams,
    q = typeof p.q === "string" ? p.q : "",
    status =
      typeof p.status === "string" &&
      ["draft", "published", "scheduled", "trash"].includes(p.status)
        ? p.status
        : "";
  const result = await listPosts({
    admin: true,
    q,
    status,
    page: Number(p.page) || 1,
    limit: 12,
  });
  const migrated = await blogMigrated();
  const labels = {
    draft: "پیش‌نویس",
    published: "منتشرشده",
    scheduled: "زمان‌بندی‌شده",
    trash: "زباله‌دان",
  };
  return (
    <>
      <BlogNav />
      <h1 data-mentor="page-heading" className="mb-6 text-2xl font-black">وبلاگ</h1>
      {!migrated && (
        <p
          role="alert"
          className="mb-6 rounded-xl bg-orange-500/10 p-4 text-sm"
        >
          مقاله‌های قبلی با اولین ذخیره مقاله به‌صورت خودکار به بخش وبلاگ منتقل
          می‌شوند.
        </p>
      )}
      <form className="mb-6 flex flex-wrap gap-3">
        <input
          name="q"
          defaultValue={q}
          placeholder="جستجوی مقاله"
          aria-label="جستجوی مقاله"
          className="flex-1"
        />
        <select name="status" defaultValue={status} aria-label="وضعیت مقالات">
          <option value="">همه مقاله‌ها</option>
          {Object.entries(labels).map(([v, l]) => (
            <option key={v} value={v}>
              {l}
            </option>
          ))}
        </select>
        <button className="admin-button">جستجو</button>
      </form>
      <p className="mb-4 text-xs text-muted-foreground">
        {result.total.toLocaleString("fa-IR")} مقاله
      </p>
      <div className="space-y-3">
        {result.posts.map((post) => (
          <article data-mentor-record={post.id}
            key={post.id}
            className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border bg-card p-5"
          >
            <div>
              <Link
                className="font-bold hover:text-primary"
                href={`/admin/blog/${post.id}`}
              >
                {post.title}
              </Link>
              <p className="mt-2 text-xs text-muted-foreground">
                {publicPost(post) ? "منتشرشده" : labels[post.status]} ·{" "}
                {dateLabel(post.publishAt)} · {post.author}
              </p>
              {!publicPost(post) && (
                <p className="mt-2 max-w-xl text-xs leading-6 text-muted-foreground">
                  {publicationMessage(post)}
                </p>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              <Link className="admin-secondary" href={`/admin/blog/${post.id}`}>
                ویرایش
              </Link>
              <Link
                className="admin-secondary"
                href={`/admin/blog/preview/${post.id}`}
                target="_blank"
              >
                پیش‌نمایش
              </Link>
              {publicPost(post) && (
                <Link
                  className="admin-secondary"
                  href={`/blog/${encodeURIComponent(post.slug)}`}
                  target="_blank"
                >
                  مشاهده در سایت
                </Link>
              )}
              <ActionForm
                action={changePostStatus}
                label={
                  post.status === "trash" ? "بازیابی پیش‌نویس" : "زباله‌دان"
                }
                confirm={
                  post.status !== "trash"
                    ? "مقاله به زباله‌دان منتقل شود؟"
                    : undefined
                }
              >
                <input type="hidden" name="id" value={post.id} />
                <input type="hidden" name="version" value={post.updatedAt} />
                <input
                  type="hidden"
                  name="status"
                  value={post.status === "trash" ? "draft" : "trash"}
                />
              </ActionForm>
            </div>
          </article>
        ))}
      </div>
      {!result.posts.length && (
        <p className="rounded-xl border border-dashed border-border p-10 text-center">
          مقاله‌ای پیدا نشد.
        </p>
      )}
      <Pagination
        page={result.page}
        pages={result.pages}
        href={(n) =>
          `/admin/blog?${new URLSearchParams({ q, status, page: String(n) })}`
        }
      />
    </>
  );
}
