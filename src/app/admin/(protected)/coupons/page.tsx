import { connectDB } from "@/lib/db";
import { CouponModel } from "@/models/Coupon";
import { adminQuery } from "@/lib/admin-query";
import { Badge, EmptyState, PageHeading, Pagination, SearchFilter } from "@/components/admin/AdminUI";
import CouponForm from "@/components/admin/CouponForm";
import { formatToman } from "@/lib/format";

export default async function CouponsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { q, status, regex, page, skip } = adminQuery(await searchParams);
  await connectDB();
  const now = new Date();
  const filter = { ...(q ? { code: regex } : {}), ...(status === "active" ? { isActive: true } : status === "inactive" ? { isActive: false } : {}) };
  const [coupons, total] = await Promise.all([
    CouponModel.find(filter).sort({ createdAt: -1 }).skip(skip).limit(20).lean(),
    CouponModel.countDocuments(filter),
  ]);
  return <>
    <PageHeading title="تخفیف‌ها" description="کد تخفیف درصدی یا مبلغ ثابت بسازید، زمان اعتبار را تعیین کنید و هر زمان خواستید آن را غیرفعال کنید." />
    <details data-mentor="create" className="admin-panel mb-6" open={!total && !q && !status}>
      <summary className="cursor-pointer text-base font-bold">ساخت کد تخفیف</summary>
      <div className="mt-5"><CouponForm /></div>
    </details>
    <SearchFilter q={q} status={status} options={[{ value: "active", label: "فعال" }, { value: "inactive", label: "غیرفعال" }]} />
    {!coupons.length && <EmptyState text="کد تخفیفی برای نمایش وجود ندارد." />}
    <div className="space-y-4">{coupons.map((coupon) => {
      const label = !coupon.isActive ? "غیرفعال" : coupon.expiresAt && coupon.expiresAt <= now ? "منقضی‌شده" : coupon.startsAt && coupon.startsAt > now ? "زمان‌بندی‌شده" : "فعال";
      return <details data-mentor-record={String(coupon._id)} key={`${coupon._id}-${coupon.updatedAt.toISOString()}`} className="admin-panel">
        <summary className="flex cursor-pointer flex-wrap items-center gap-4">
          <bdi className="font-bold text-primary">{coupon.code}</bdi>
          <span className="text-sm">{coupon.kind === "percent" ? `${coupon.value.toLocaleString("fa-IR")}٪` : formatToman(coupon.value)}</span>
          <Badge tone={label === "فعال" ? "green" : "gray"}>{label}</Badge>
          <span className="mr-auto text-xs text-muted-foreground">ویرایش</span>
        </summary>
        <div className="mt-5 border-t border-border pt-5"><CouponForm coupon={{
          id: String(coupon._id), code: coupon.code, kind: coupon.kind, value: String(coupon.value),
          minSubtotal: String(coupon.minSubtotal), maxDiscount: coupon.maxDiscount == null ? "" : String(coupon.maxDiscount),
          startsAt: coupon.startsAt ? new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Tehran" }).format(coupon.startsAt) : "",
          expiresAt: coupon.expiresAt ? new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Tehran" }).format(coupon.expiresAt) : "",
          isActive: coupon.isActive,
        }} /></div>
      </details>;
    })}</div>
    <Pagination page={page} total={total} path="/admin/coupons" q={q} status={status} />
  </>;
}
