import { connectDB } from "@/lib/db";
import { UserModel } from "@/models/User";
import { OrderModel } from "@/models/Order";
import { adminQuery } from "@/lib/admin-query";
import {
  PageHeading,
  SearchFilter,
  Pagination,
  Field,
  Badge,
  EmptyState,
} from "@/components/admin/AdminUI";
import ActionForm from "@/components/admin/ActionForm";
import { saveCustomer } from "@/app/admin/manage-actions";
import { formatToman } from "@/lib/format";
import { UserRound, ChevronDown } from "lucide-react";
export default async function UsersPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { q, status, regex, page, skip } = adminQuery(await searchParams);
  await connectDB();
  const filter = {
    ...(q
      ? { $or: [{ name: regex }, { mobileNumber: regex }, { email: regex }] }
      : {}),
    ...(status === "blocked"
      ? { isBlocked: true }
      : status === "active"
        ? { isBlocked: { $ne: true } }
        : {}),
  };
  const [users, total] = await Promise.all([
    UserModel.find(filter)
      .select("name mobileNumber email isBlocked createdAt addresses")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(20)
      .lean(),
    UserModel.countDocuments(filter),
  ]);
  const purchases = await OrderModel.aggregate<{
    _id: string;
    count: number;
    total: number;
  }>([
    {
      $match: {
        userId: { $in: users.map((u) => u._id) },
        paymentStatus: "paid",
      },
    },
    {
      $group: {
        _id: "$userId",
        count: { $sum: 1 },
        total: { $sum: "$totalAmount" },
      },
    },
  ]);
  const byUser = new Map(purchases.map((p) => [String(p._id), p]));
  return (
    <>
      <PageHeading
        title="مشتریان فروشگاه"
        description="اطلاعات مشتریان، سابقه خرید و دسترسی حساب‌ها را مدیریت کنید."
      />
      <SearchFilter
        q={q}
        status={status}
        options={[
          { value: "active", label: "فعال" },
          { value: "blocked", label: "مسدود" },
        ]}
      />
      {!users.length && <EmptyState text="مشتری‌ای با این مشخصات پیدا نشد." />}
      <div className="grid items-start gap-4 xl:grid-cols-2">
        {users.map((user) => (
          <details data-mentor-record={String(user._id)}
            key={`${user._id}-${user.isBlocked}`}
            className="admin-panel group"
          >
            <summary className="flex items-center gap-3">
              <span className="flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                <UserRound className="size-5" />
              </span>
              <div className="min-w-0 flex-1">
                <h2 className="font-bold">{user.name}</h2>
                <p className="mt-1 text-xs text-muted-foreground">
                  <bdi>{user.mobileNumber}</bdi>
                </p>
              </div>
              <Badge tone={user.isBlocked ? "orange" : "green"}>
                {user.isBlocked ? "مسدود" : "فعال"}
              </Badge>
              <ChevronDown className="size-4 group-open:rotate-180" />
            </summary>
            <div className="mt-5 grid grid-cols-2 gap-3 rounded-xl bg-background p-3 text-xs">
              <div>
                <p className="text-muted-foreground">سفارش پرداخت‌شده</p>
                <p className="mt-2 font-bold">
                  {(byUser.get(String(user._id))?.count ?? 0).toLocaleString(
                    "fa-IR",
                  )}
                </p>
              </div>
              <div>
                <p className="text-muted-foreground">مجموع خرید</p>
                <p className="mt-2 font-bold">
                  {formatToman(byUser.get(String(user._id))?.total ?? 0)}
                </p>
              </div>
            </div>
            <ActionForm mentorId="customer" action={saveCustomer} className="mt-5">
              <input type="hidden" name="id" value={String(user._id)} />
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="نام و نام خانوادگی">
                  <input
                    name="name"
                    required
                    defaultValue={user.name}
                    maxLength={100}
                  />
                </Field>
                <Field label="شماره موبایل">
                  <input
                    name="mobileNumber"
                    dir="ltr"
                    required
                    defaultValue={user.mobileNumber}
                    maxLength={11}
                  />
                </Field>
                <Field label="ایمیل">
                  <input
                    name="email"
                    type="email"
                    dir="ltr"
                    defaultValue={user.email ?? ""}
                  />
                </Field>
                <label className="flex items-center gap-2 text-sm">
                  <input
                    name="isBlocked"
                    type="checkbox"
                    defaultChecked={user.isBlocked}
                  />
                  مسدود کردن حساب
                </label>
              </div>
              <p className="text-xs leading-6 text-muted-foreground">
                مسدودسازی، ورود و استفاده از نشست‌های فعلی حساب را متوقف می‌کند.
                سوابق سفارش حفظ می‌شوند.
              </p>
            </ActionForm>
            {user.addresses.length > 0 && (
              <div className="mt-5 border-t border-border pt-4">
                <h3 className="mb-2 text-xs font-bold">نشانی‌های ثبت‌شده</h3>
                {user.addresses.map((a, i) => (
                  <p
                    key={i}
                    className="text-xs leading-7 text-muted-foreground"
                  >
                    {a.city}، {a.address} · {a.receiverName}
                  </p>
                ))}
              </div>
            )}
          </details>
        ))}
      </div>
      <Pagination
        page={page}
        total={total}
        path="/admin/users"
        q={q}
        status={status}
      />
    </>
  );
}
