import { connectDB } from "@/lib/db";
import { ReviewModel } from "@/models/Review";
import { UserModel } from "@/models/User";
import { ProductModel } from "@/models/Product";
import { adminQuery } from "@/lib/admin-query";
import {
  PageHeading,
  SearchFilter,
  Pagination,
  Badge,
  EmptyState,
} from "@/components/admin/AdminUI";
import ActionForm from "@/components/admin/ActionForm";
import { moderateReview } from "@/app/admin/manage-actions";
import Link from "next/link";
import { Star } from "lucide-react";
export default async function ReviewsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { q, status, regex, page, skip } = adminQuery(await searchParams);
  await connectDB();
  const filter = {
    isDeleted: { $ne: true },
    ...(q ? { comment: regex } : {}),
    ...(status === "pending"
      ? { isApproved: false, isRejected: { $ne: true } }
      : status === "approved"
        ? { isApproved: true }
        : status === "rejected"
          ? { isRejected: true }
        : {}),
  };
  const [reviews, total] = await Promise.all([
    ReviewModel.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(20)
      .lean(),
    ReviewModel.countDocuments(filter),
  ]);
  const [users, products] = await Promise.all([
    UserModel.find({ _id: { $in: reviews.map((r) => r.userId) } })
      .select("name")
      .lean(),
    ProductModel.find({ _id: { $in: reviews.map((r) => r.productId) } })
      .select("name slug")
      .lean(),
  ]);
  return (
    <>
      <PageHeading
        title="دیدگاه‌های مشتریان"
        description="دیدگاه‌ها را بررسی کنید؛ فقط نظرات تأییدشده در صفحه محصول نمایش داده می‌شوند."
      />
      <SearchFilter
        q={q}
        status={status}
        options={[
          { value: "pending", label: "در انتظار تأیید" },
          { value: "approved", label: "تأییدشده" },
          { value: "rejected", label: "ردشده" },
        ]}
      />
      {!reviews.length && <EmptyState text="دیدگاهی برای نمایش وجود ندارد." />}
      <div className="grid gap-4 xl:grid-cols-2">
        {reviews.map((review) => {
          const product = products.find(
            (p) => String(p._id) === String(review.productId),
          );
          return (
            <article data-mentor-record={String(review._id)} key={String(review._id)} className="admin-panel">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-sm font-bold">
                  {users.find((u) => String(u._id) === String(review.userId))
                    ?.name ?? "کاربر"}
                </h2>
                <Badge tone={review.isApproved ? "green" : "orange"}>
                  {review.isApproved ? "تأییدشده" : review.isRejected ? "ردشده" : "در انتظار تأیید"}
                </Badge>
              </div>
              {product && (
                <Link
                  href={`/product/${product.slug}`}
                  target="_blank"
                  className="mt-3 block text-xs leading-6 text-primary"
                >
                  {product.name}
                </Link>
              )}
              <div className="my-3 flex items-center gap-1 text-xs text-amber-600">
                <Star className="size-4 fill-current" />
                {review.rating.toLocaleString("fa-IR")} از ۵
                <span className="mr-auto text-muted-foreground">
                  {new Date(review.createdAt).toLocaleDateString("fa-IR")}
                </span>
              </div>
              <p className="mb-5 whitespace-pre-wrap text-sm leading-8 text-muted-foreground">
                {review.comment}
              </p>
              <div className="flex flex-wrap gap-3">
                <ActionForm
                  mentorId="review" action={moderateReview}
                  label={review.isApproved ? "لغو تأیید" : "تأیید و نمایش"}
                >
                  <input type="hidden" name="id" value={String(review._id)} />
                  <input
                    type="hidden"
                    name="operation"
                    value={review.isApproved ? "reject" : "approve"}
                  />
                </ActionForm>
                {!review.isApproved && !review.isRejected && <ActionForm mentorId="review" action={moderateReview} label="رد دیدگاه">
                  <input type="hidden" name="id" value={String(review._id)} />
                  <input type="hidden" name="operation" value="reject" />
                </ActionForm>}
                <ActionForm
                  mentorId="review" action={moderateReview}
                  label="حذف"
                  confirm="دیدگاه حذف شود؟ امکان ثبت دوباره برای این کاربر باز نخواهد شد."
                >
                  <input type="hidden" name="id" value={String(review._id)} />
                  <input type="hidden" name="operation" value="delete" />
                </ActionForm>
              </div>
            </article>
          );
        })}
      </div>
      <Pagination
        page={page}
        total={total}
        path="/admin/reviews"
        q={q}
        status={status}
      />
    </>
  );
}
