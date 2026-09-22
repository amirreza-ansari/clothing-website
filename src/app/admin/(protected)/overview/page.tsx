import { getAdminNow } from "@/lib/admin-query";
import Link from "next/link";
import { connectDB } from "@/lib/db";
import { ProductModel } from "@/models/Product";
import { OrderModel } from "@/models/Order";
import { UserModel } from "@/models/User";
import { ReviewModel } from "@/models/Review";
import { PageHeading, Badge, EmptyState } from "@/components/admin/AdminUI";
import { formatToman } from "@/lib/format";
import {
  Wallet,
  ShoppingBag,
  Package,
  Users,
  ArrowUpLeft,
  Plus,
  ArrowLeft,
  Layers3,
  PanelsTopLeft,
  CircleAlert,
  Sparkles,
} from "lucide-react";
export default async function OverviewPage() {
  await connectDB();
  const now = await getAdminNow();
  const firstDay = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Tehran",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(now.getTime() - 29 * 86400000));
  const since = new Date(`${firstDay}T00:00:00+03:30`);
  const [
    products,
    customers,
    orderCount,
    sales,
    recent,
    lowStock,
    pendingReviews,
    pendingOrders,
    daily,
    topProducts,
  ] = await Promise.all([
    ProductModel.countDocuments(),
    UserModel.countDocuments(),
    OrderModel.countDocuments(),
    OrderModel.aggregate<{ total: number; count: number }>([
      { $match: { paymentStatus: "paid", createdAt: { $gte: since } } },
      {
        $group: {
          _id: null,
          total: { $sum: "$totalAmount" },
          count: { $sum: 1 },
        },
      },
    ]),
    OrderModel.find().sort({ createdAt: -1 }).limit(5).lean(),
    ProductModel.find({
      $expr: {
        $lte: [
          { $subtract: ["$stock", { $ifNull: ["$reservedStock", 0] }] },
          3,
        ],
      },
    })
      .select("name stock reservedStock")
      .sort({ stock: 1 })
      .limit(5)
      .lean(),
    ReviewModel.countDocuments({ isApproved: false, isRejected: { $ne: true }, isDeleted: { $ne: true } }),
    OrderModel.countDocuments({ paymentStatus: "paid", status: "processing" }),
    OrderModel.aggregate<{ _id: string; total: number }>([
      { $match: { paymentStatus: "paid", createdAt: { $gte: since } } },
      {
        $group: {
          _id: {
            $dateToString: {
              format: "%Y-%m-%d",
              date: "$createdAt",
              timezone: "Asia/Tehran",
            },
          },
          total: { $sum: "$totalAmount" },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    OrderModel.aggregate<{
      _id: string;
      name: string;
      quantity: number;
      total: number;
    }>([
      { $match: { paymentStatus: "paid", createdAt: { $gte: since } } },
      { $unwind: "$items" },
      {
        $group: {
          _id: "$items.productId",
          name: { $first: "$items.name" },
          quantity: { $sum: "$items.qty" },
          total: { $sum: { $multiply: ["$items.price", "$items.qty"] } },
        },
      },
      { $sort: { quantity: -1 } },
      { $limit: 4 },
    ]),
  ]);
  const buckets = Array.from({ length: 30 }, (_, i) => {
    const date = new Date(now.getTime() - (29 - i) * 86400000);
    const key = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Tehran",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(date);
    return { date, total: daily.find((d) => d._id === key)?.total ?? 0 };
  });
  const max = Math.max(1, ...buckets.map((b) => b.total));
  const stats = [
    {
      label: "فروش ۳۰ روز گذشته",
      value: formatToman(sales[0]?.total ?? 0),
      detail: `${(sales[0]?.count ?? 0).toLocaleString("fa-IR")} سفارش پرداخت‌شده`,
      icon: Wallet,
      color: "text-primary bg-primary/10",
    },
    {
      label: "سفارش‌های فروشگاه",
      value: orderCount.toLocaleString("fa-IR"),
      detail: `${pendingOrders.toLocaleString("fa-IR")} سفارش آماده پردازش`,
      icon: ShoppingBag,
      color: "text-orange-600 bg-orange-500/10",
    },
    {
      label: "محصولات",
      value: products.toLocaleString("fa-IR"),
      detail: "در کاتالوگ فروشگاه",
      icon: Package,
      color: "text-violet-600 bg-violet-500/10",
    },
    {
      label: "مشتریان",
      value: customers.toLocaleString("fa-IR"),
      detail: "حساب ثبت‌شده",
      icon: Users,
      color: "text-emerald-600 bg-emerald-500/10",
    },
  ];
  return (
    <>
      <PageHeading
        title="سلام، به مرکز مدیریت خوش آمدید"
        description={new Intl.DateTimeFormat("fa-IR", {
          dateStyle: "full",
        }).format(new Date())}
        action={
          <Link href="/admin/products/new" className="admin-button">
            <Plus className="size-4" />
            محصول جدید
          </Link>
        }
      />
      <section className="relative mb-6 overflow-hidden rounded-3xl bg-gradient-to-l from-[#0757da] via-[#0965e9] to-[#3185ff] p-6 text-white sm:p-8">
        <div className="absolute -left-10 -top-20 size-72 rounded-full border-[40px] border-white/5" />
        <div className="absolute left-32 top-20 size-48 rounded-full border-[30px] border-white/5" />
        <div className="relative flex flex-col justify-between gap-6 md:flex-row md:items-center">
          <div>
            <span className="mb-3 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[11px]">
              <Sparkles className="size-3" />
              همه چیز برای یک فروشگاه بهتر
            </span>
            <h2 className="text-xl font-extrabold sm:text-2xl xl:text-xl 2xl:text-2xl">
              نبض فروشگاه، در دستان شما
            </h2>
            <p className="mt-3 max-w-xl text-sm leading-7 text-blue-100">
              محصول تازه اضافه کنید، ویترین را به‌روز نگه دارید و سفارش‌های
              مشتریان را به مقصد برسانید.
            </p>
          </div>
          <Link
            href="/admin/content"
            className="flex shrink-0 items-center justify-center gap-3 rounded-xl bg-white px-5 py-3 text-sm font-bold text-blue-700"
          >
            ویرایش ویترین
            <ArrowUpLeft className="size-4" />
          </Link>
        </div>
      </section>
      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map(({ label, value, detail, icon: Icon, color }) => (
          <div key={label} className="admin-panel">
            <div className="mb-5 flex items-center justify-between">
              <p className="text-xs font-medium text-muted-foreground">
                {label}
              </p>
              <span className={`rounded-xl p-2.5 ${color}`}>
                <Icon className="size-5" />
              </span>
            </div>
            <p className="text-xl font-extrabold sm:text-2xl xl:text-xl 2xl:text-2xl">
              {value}
            </p>
            <p className="mt-3 text-[11px] text-muted-foreground">{detail}</p>
          </div>
        ))}
      </div>
      <div className="mb-6 grid gap-5 xl:grid-cols-[1.7fr_1fr]">
        <section data-mentor="overview-sales" className="admin-panel min-w-0">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="font-bold">روند فروش</h2>
              <p className="mt-2 text-xs text-muted-foreground">
                مبلغ سفارش‌های پرداخت‌شده · ۳۰ روز گذشته
              </p>
            </div>
            <Badge>تومان</Badge>
          </div>
          <div
            className="mt-7 flex h-44 items-end gap-1.5 border-b border-border pb-1"
            aria-label="نمودار فروش روزانه"
          >
            {buckets.map((b, i) => (
              <div
                key={i}
                className="group relative flex h-full min-w-0 flex-1 items-end"
              >
                <div
                  className={`w-full rounded-t-md ${b.total ? "bg-primary/80 hover:bg-primary" : "bg-muted"}`}
                  style={{ height: `${Math.max(2, (b.total / max) * 100)}%` }}
                  title={`${b.date.toLocaleDateString("fa-IR")}: ${formatToman(b.total)}`}
                />
                <span className="sr-only">
                  {b.date.toLocaleDateString("fa-IR")}: {formatToman(b.total)}
                </span>
              </div>
            ))}
          </div>
          <div className="mt-3 flex justify-between text-[10px] text-muted-foreground">
            <span>{buckets[0].date.toLocaleDateString("fa-IR")}</span>
            <span>امروز</span>
          </div>
          {!sales.length && (
            <p className="mt-4 text-center text-xs text-muted-foreground">
              پس از اولین پرداخت موفق، نمودار فروش شما شکل می‌گیرد.
            </p>
          )}
        </section>
        <section className="admin-panel">
          <h2 className="mb-5 font-bold">دسترسی سریع</h2>
          <div className="space-y-3">
            {[
              {
                href: "/admin/categories",
                title: "دسته‌بندی‌های فروشگاه",
                text: "تصویر، ترتیب و زیرمجموعه‌ها",
                icon: Layers3,
              },
              {
                href: "/admin/orders?status=processing",
                title: "سفارش‌های آماده پردازش",
                text: `${pendingOrders.toLocaleString("fa-IR")} سفارش پرداخت‌شده`,
                icon: ShoppingBag,
              },
              {
                href: "/admin/reviews?status=pending",
                title: "دیدگاه‌های در انتظار تأیید",
                text: `${pendingReviews.toLocaleString("fa-IR")} دیدگاه`,
                icon: PanelsTopLeft,
              },
            ].map(({ href, title, text, icon: Icon }) => (
              <Link
                key={href}
                data-mentor={href.startsWith("/admin/reviews") ? "overview-reviews" : undefined}
                href={href}
                className="flex items-center gap-3 rounded-2xl border border-border/70 p-3 transition-colors hover:bg-muted"
              >
                <span className="rounded-xl bg-primary/5 p-3 text-primary">
                  <Icon className="size-5" />
                </span>
                <div className="flex-1">
                  <p className="text-xs font-bold">{title}</p>
                  <p className="mt-2 text-[11px] text-muted-foreground">
                    {text}
                  </p>
                </div>
                <ArrowLeft className="size-4 text-muted-foreground" />
              </Link>
            ))}
          </div>
        </section>
      </div>
      <div className="grid items-start gap-5 xl:grid-cols-[1.7fr_1fr]">
        <section data-mentor="overview-orders" className="admin-panel">
          <div className="mb-5 flex justify-between">
            <h2 className="font-bold">آخرین سفارش‌ها</h2>
            <Link href="/admin/orders" className="text-xs text-primary">
              مشاهده همه ←
            </Link>
          </div>
          {!recent.length ? (
            <EmptyState text="هنوز سفارشی ثبت نشده است." />
          ) : (
            <div className="divide-y divide-border">
              {recent.map((order) => (
                <Link
                  href={`/admin/orders?q=${order._id}`}
                  key={String(order._id)}
                  className="flex flex-wrap items-center justify-between gap-3 py-4"
                >
                  <div>
                    <p className="text-sm font-bold">
                      {order.address.receiverName}
                    </p>
                    <p className="mt-1 text-[11px] text-muted-foreground">
                      {new Date(order.createdAt).toLocaleDateString("fa-IR")}
                    </p>
                  </div>
                  <Badge
                    tone={order.paymentStatus === "paid" ? "green" : "orange"}
                  >
                    {order.paymentStatus === "paid"
                      ? "پرداخت‌شده"
                      : order.paymentStatus === "failed"
                        ? "ناموفق"
                        : "در انتظار پرداخت"}
                  </Badge>
                  <p className="text-xs font-bold">
                    {formatToman(order.totalAmount)}
                  </p>
                </Link>
              ))}
            </div>
          )}
          <h3 className="mb-3 mt-6 border-t border-border pt-5 text-sm font-bold">
            پرفروش‌های ۳۰ روز گذشته
          </h3>
          {topProducts.length ? (
            topProducts.map((p, i) => (
              <div key={p._id} className="flex items-start gap-3 py-3">
                <span className="rounded-lg bg-muted px-2 py-1 text-xs">
                  {(i + 1).toLocaleString("fa-IR")}
                </span>
                <p className="flex-1 text-xs leading-6">{p.name}</p>
                <span className="text-xs text-primary">
                  {p.quantity.toLocaleString("fa-IR")} عدد
                </span>
              </div>
            ))
          ) : (
            <p className="text-xs text-muted-foreground">
              هنوز فروش ثبت‌شده‌ای در این بازه وجود ندارد.
            </p>
          )}
        </section>
        <section data-mentor="overview-stock" className="admin-panel">
          <h2 className="flex items-center gap-2 font-bold">
            <CircleAlert className="size-5 text-orange-500" />
            نیاز به توجه
          </h2>
          <p className="mb-5 mt-2 text-xs text-muted-foreground">
            موجودی قابل فروش، ۳ عدد یا کمتر
          </p>
          {lowStock.length ? (
            lowStock.map((p) => (
              <Link
                key={String(p._id)}
                href={`/admin/products/${p._id}`}
                className="mb-3 block rounded-xl bg-background p-3"
              >
                <p className="text-xs font-medium leading-7">{p.name}</p>
                <div className="mt-2 flex justify-between">
                  <Badge tone="orange">
                    {Math.max(
                      0,
                      p.stock - (p.reservedStock ?? 0),
                    ).toLocaleString("fa-IR")}{" "}
                    عدد
                  </Badge>
                  <span className="text-[11px] text-primary">
                    ویرایش موجودی ←
                  </span>
                </div>
              </Link>
            ))
          ) : (
            <p className="py-8 text-center text-xs text-muted-foreground">
              محصولی با موجودی کم وجود ندارد.
            </p>
          )}
          <Link
            href="/admin/products?status=low"
            className="mt-3 block text-center text-xs text-primary"
          >
            بررسی موجودی محصولات
          </Link>
        </section>
      </div>
    </>
  );
}
