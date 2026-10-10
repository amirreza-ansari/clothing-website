import Link from "next/link";
import { ArrowLeft, Heart, MapPin, PackageCheck, Truck } from "lucide-react";
import { AccountHeading, EmptyOrders, OrderCard } from "@/components/account/AccountUI";
import { requireAccountUser, customerOrderScope, CUSTOMER_ORDER_FIELDS } from "@/lib/account";
import { OrderModel } from "@/models/Order";
import { formatNumber } from "@/lib/format";

export default async function AccountPage() {
  const user = await requireAccountUser();
  const [active, delivered, recent] = await Promise.all([
    OrderModel.countDocuments(customerOrderScope(user._id, "active")),
    OrderModel.countDocuments(customerOrderScope(user._id, "delivered")),
    OrderModel.find({ userId: user._id }).select(CUSTOMER_ORDER_FIELDS).sort({ createdAt: -1, _id: -1 }).limit(3).lean(),
  ]);
  const stats = [
    { label: "سفارش جاری", value: active, icon: Truck, href: "/account/orders?status=active" },
    { label: "تحویل‌شده", value: delivered, icon: PackageCheck, href: "/account/orders?status=delivered" },
    { label: "علاقه‌مندی", value: user.favoriteCount, icon: Heart, href: "/favorites" },
    { label: "آدرس ذخیره‌شده", value: user.addresses.length, icon: MapPin, href: "/account/addresses" },
  ];
  return <>
    <AccountHeading title={`${user.name}، خوش آمدید`} description="از اینجا خریدهای خود را پیگیری کنید و اطلاعات حسابتان را به‌روز نگه دارید." />
    <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">{stats.map(({ label, value, icon: Icon, href }) => <Link key={href} href={href} className="rounded-2xl border border-border bg-card p-4 transition-colors hover:border-primary/40"><Icon className="mb-4 size-5 text-primary" aria-hidden="true" /><strong className="text-2xl font-black">{formatNumber(value)}</strong><span className="mt-1 block text-xs text-muted-foreground">{label}</span></Link>)}</div>
    <section className="space-y-4"><div className="flex items-center justify-between gap-3"><h2 className="text-lg font-black">آخرین سفارش‌ها</h2><Link href="/account/orders" className="flex items-center gap-1 text-sm font-semibold text-primary">مشاهده همه<ArrowLeft className="size-4" /></Link></div>
      {recent.length ? recent.map((order) => <OrderCard key={String(order._id)} order={order} />) : <EmptyOrders />}
    </section>
    <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-primary/5 p-5"><div><h2 className="font-bold">برای سفارشتان راهنمایی می‌خواهید؟</h2><p className="mt-2 text-sm text-muted-foreground">برای پیگیری خرید، شناسه سفارش را در اختیار پشتیبانی قرار دهید.</p></div><Link href="/account/support" className="text-sm font-bold text-primary">گفت‌وگو با پشتیبانی ←</Link></div>
  </>;
}
