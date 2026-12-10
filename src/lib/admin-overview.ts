import "server-only";
import { Types, type PipelineStage } from "mongoose";
import { connectDB } from "@/lib/db";
import { OrderModel } from "@/models/Order";
import { ProductModel } from "@/models/Product";
import { UserModel } from "@/models/User";
import { ReviewModel } from "@/models/Review";
import { adminQuery } from "@/lib/admin-query";
import { ORDER_STATUSES, PAYMENT_STATUSES } from "@/types/order";
import { dayMs, dayKey, shiftDay, orderPageSize, stockLimit, initialQuery, timeZone, type Range, type OrderPage, type OrderQuery, type StatusCounts, type Status, type SalesPoint, type Rankings } from "./overview-metrics";

const dateGroup = { $dateToString: { format: "%Y-%m-%d", date: "$createdAt", timezone: timeZone } };
const keys = (start: string, count: number) => Array.from({ length: count }, (_, index) => shiftDay(start, index));

function midnight(day: string) {
  const offset = new Intl.DateTimeFormat("en", { timeZone, timeZoneName: "longOffset" }).formatToParts(new Date(day + "T12:00Z")).find(part => part.type === "timeZoneName")!.value.slice(3);
  return new Date(day + "T00:00:00" + offset);
}
export async function salesSeries({ start, end }: Range): Promise<SalesPoint[]> {
  const count = 1 + (Date.parse(end) - Date.parse(start)) / dayMs;
  const prior = shiftDay(start, -count);
  await connectDB();
  const grouped = await OrderModel.aggregate<{ _id: string; sales: number; paid: number }>([
    { $match: { paymentStatus: "paid", createdAt: { $gte: midnight(prior), $lt: midnight(shiftDay(end, 1)) } } },
    { $group: { _id: dateGroup, sales: { $sum: "$totalAmount" }, paid: { $sum: 1 } } },
  ]);
  const days = new Map(grouped.map(row => [row._id, row]));
  return keys(start, count).map((day, index) => {
    const previousDay = shiftDay(prior, index);
    return { day, previousDay, sales: days.get(day)?.sales ?? 0, paid: days.get(day)?.paid ?? 0, previous: days.get(previousDay)?.sales ?? 0 };
  });
}

export async function recentOrders(input: OrderQuery): Promise<OrderPage> {
  await connectDB();
  const { q, regex, status, page } = adminQuery({ ...input, page: String(input.page) });
  const shipment = ORDER_STATUSES.find(value => value === status);
  const payment = PAYMENT_STATUSES.find(value => value === status);
  const suffix = q.replace(/^#/, "");
  const filter = {
    ...(shipment ? { status: shipment } : payment ? { paymentStatus: payment } : {}),
    ...(q ? { $or: [{ "address.receiverName": regex }, { "items.name": regex }, { trackingCode: regex },
      ...(Types.ObjectId.isValid(suffix) ? [{ _id: new Types.ObjectId(suffix) }] :
        /^[a-f0-9]{6}$/i.test(suffix) ? [{ $expr: { $eq: [{ $substrBytes: [{ $toString: "$_id" }, 18, 6] }, suffix.toLowerCase()] } }] : []),
    ] } : {}),
  };
  const total = await OrderModel.countDocuments(filter);
  const actual = Math.min(page, Math.max(1, Math.ceil(total / orderPageSize)));
  const sort = input.sort === "amount" ? "-totalAmount -_id" : input.sort === "oldest" ? "createdAt _id" : "-createdAt -_id";
  const orders = await OrderModel.find(filter).sort(sort).skip((actual - 1) * orderPageSize).limit(orderPageSize)
    .select("address.receiverName items.name totalAmount createdAt status paymentStatus").lean();
  return { total, page: actual, rows: orders.map(order => ({
    id: String(order._id), customer: order.address.receiverName, product: order.items[0]?.name ?? "—", extra: Math.max(order.items.length - 1, 0), total: order.totalAmount, createdAt: order.createdAt.toISOString(), payment: order.paymentStatus, status: order.status,
  })) };
}

type Ranked = { _id: string; name: string; quantity: number; total: number };
async function topProducts(since: Date): Promise<Rankings> {
  const [ranks] = await OrderModel.aggregate<{ quantity: Ranked[]; total: Ranked[] }>([
    { $match: { paymentStatus: "paid", createdAt: { $gte: since } } }, { $unwind: "$items" },
    { $group: { _id: "$items.productId", name: { $first: "$items.name" }, quantity: { $sum: "$items.qty" }, total: { $sum: { $multiply: ["$items.qty", "$items.price"] } } } },
    { $facet: { quantity: [{ $sort: { quantity: -1, total: -1, _id: 1 } }, { $limit: 5 }], total: [{ $sort: { total: -1, quantity: -1, _id: 1 } }, { $limit: 5 }] } },
  ]);
  const ids = [...new Set([...ranks.quantity, ...ranks.total].map(row => row._id))].filter(id => Types.ObjectId.isValid(id));
  const products = await ProductModel.find({ _id: { $in: ids } }).select("images name").lean();
  const catalog = new Map(products.map(product => [String(product._id), product]));
  const enrich = (rows: Ranked[]) => rows.map(row => ({ id: row._id, name: catalog.get(row._id)?.name ?? row.name, image: catalog.get(row._id)?.images?.[0], total: row.total, quantity: row.quantity }));
  return { quantity: enrich(ranks.quantity), total: enrich(ranks.total) };
}

export async function overview(now: Date) {
  await connectDB();
  const today = dayKey(now);
  const start = shiftDay(today, -29);
  const since = midnight(start);
  const history: PipelineStage[] = [
    { $match: { createdAt: { $gte: midnight(shiftDay(today, -59)) } } },
    { $group: { _id: dateGroup, count: { $sum: 1 } } },
  ];
  type Daily = { _id: string; count: number };
  const customerFilter = { role: { $ne: "admin" } } as const;
  const [sales, statusRows, products, customers, newOrders, newProducts, newCustomers, rankings, orders, stock, reviews] = await Promise.all([
    salesSeries({ start, end: today }),
    OrderModel.aggregate<{ _id: { status: Status; payment: Status }; count: number }>([{ $group: { _id: { status: "$status", payment: "$paymentStatus" }, count: { $sum: 1 } } }]),
    ProductModel.countDocuments(), UserModel.countDocuments(customerFilter),
    OrderModel.aggregate<Daily>(history), ProductModel.aggregate<Daily>(history), UserModel.aggregate<Daily>([{ $match: customerFilter }, ...history]),
    topProducts(since), recentOrders(initialQuery),
    ProductModel.aggregate<{ _id: Types.ObjectId; name: string; image?: string; available: number }>([
      { $project: { name: 1, image: { $arrayElemAt: ["$images", 0] }, available: { $max: [0, { $subtract: ["$stock", { $ifNull: ["$reservedStock", 0] }] }] } } },
      { $match: { available: { $lte: stockLimit } } }, { $sort: { available: 1, _id: 1 } }, { $limit: 5 },
    ]),
    ReviewModel.countDocuments({ isApproved: false, isRejected: { $ne: true }, isDeleted: { $ne: true } }),
  ]);
  const counts: StatusCounts = { processing: 0, shipped: 0, delivered: 0, canceled: 0, pending: 0, paid: 0, failed: 0 };
  let awaiting = 0;
  for (const { _id, count } of statusRows) {
    counts[_id.status] += count; counts[_id.payment] += count;
    if (_id.status === "processing" && _id.payment === "paid") awaiting += count;
  }
  const trend = (rows: Daily[]) => {
    const map = new Map(rows.map(row => [row._id, row.count]));
    return keys(shiftDay(today, -59), 60).map(key => map.get(key) ?? 0);
  };
  return { today, sales, counts, products, customers, awaiting, reviews, rankings, orders, stock, trends: [trend(newOrders), trend(newProducts), trend(newCustomers)] };
}

