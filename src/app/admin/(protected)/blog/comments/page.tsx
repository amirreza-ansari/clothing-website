import Link from "next/link";
import BlogNav from "@/components/admin/blog/BlogNav";
import ActionForm from "@/components/admin/ActionForm";
import { Pagination } from "@/components/blog/BlogUI";
import { connectDB } from "@/lib/db";
import { BlogCommentModel, BlogPostModel } from "@/models/Blog";
import { dateLabel } from "@/lib/blog/content";
import { moderateBlogComment } from "@/app/admin/blog-actions";
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await connectDB();
  const p = await searchParams,
    status =
      typeof p.status === "string" &&
      ["pending", "approved", "rejected"].includes(p.status)
        ? p.status
        : "pending",
    page = Math.max(1, Math.min(10000, Math.floor(Number(p.page)) || 1));
  const [rows, total] = await Promise.all([
    BlogCommentModel.find({ status })
      .sort({ createdAt: -1 })
      .skip((page - 1) * 20)
      .limit(20)
      .lean(),
    BlogCommentModel.countDocuments({ status }),
  ]);
  const posts = await BlogPostModel.find({
    _id: { $in: rows.map((r) => r.postId) },
  })
    .select("title")
    .lean();
  return (
    <>
      <BlogNav />
      <h1 data-mentor="page-heading" className="mb-6 text-2xl font-black">دیدگاه‌های وبلاگ</h1>
      <nav className="mb-6 flex gap-3">
        {[
          ["pending", "در انتظار بررسی"],
          ["approved", "تأییدشده"],
          ["rejected", "ردشده"],
        ].map(([key, label]) => (
          <Link
            key={key}
            href={`/admin/blog/comments?status=${key}`}
            className={status === key ? "admin-button" : "admin-secondary"}
          >
            {label}
          </Link>
        ))}
      </nav>
      <div className="space-y-5">
        {rows.map((row) => (
          <article data-mentor-record={String(row._id)}
            key={String(row._id)}
            className="rounded-2xl border border-border bg-card p-5"
          >
            <div className="mb-4 flex flex-wrap justify-between gap-3 text-xs">
              <b>{String(row.name)}</b>
              <span>
                {dateLabel(new Date(String(row.createdAt)).toISOString())}
              </span>
            </div>
            <Link
              href={`/admin/blog/${row.postId}`}
              className="text-xs text-primary"
            >
              {String(
                posts.find((p) => String(p._id) === row.postId)?.title ??
                  "مقاله",
              )}
            </Link>
            <p className="my-4 whitespace-pre-wrap text-sm leading-8">
              {String(row.text)}
            </p>
            <ActionForm mentorId="blog-comment" action={moderateBlogComment}>
              <input type="hidden" name="id" value={String(row._id)} />
              <label className="block text-xs">
                وضعیت
                <select name="status" defaultValue={String(row.status)}>
                  <option value="pending">در انتظار بررسی</option>
                  <option value="approved">تأییدشده</option>
                  <option value="rejected">ردشده</option>
                </select>
              </label>
              <label className="block text-xs">
                پاسخ مدیر
                <textarea
                  name="reply"
                  defaultValue={String(row.reply ?? "")}
                  maxLength={3000}
                  rows={3}
                />
              </label>
            </ActionForm>
            <div className="mt-4">
              <ActionForm
                mentorId="blog-comment" action={moderateBlogComment}
                label="حذف دیدگاه"
                confirm="این دیدگاه برای همیشه حذف شود؟"
              >
                <input type="hidden" name="id" value={String(row._id)} />
                <input type="hidden" name="status" value="delete" />
              </ActionForm>
            </div>
          </article>
        ))}
      </div>
      {!rows.length && (
        <p className="p-8 text-center text-muted-foreground">
          دیدگاهی در این بخش وجود ندارد.
        </p>
      )}
      <Pagination
        page={page}
        pages={Math.ceil(total / 20)}
        href={(n) => `/admin/blog/comments?status=${status}&page=${n}`}
      />
    </>
  );
}
