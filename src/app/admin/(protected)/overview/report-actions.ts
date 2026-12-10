"use server";

import { isAdminRequest } from "@/lib/admin-auth";
import { recentOrders, salesSeries } from "@/lib/admin-overview";
import { dayKey, validRange, type Range, type OrderQuery } from "@/lib/overview-metrics";

export async function loadSales(range: Range) {
  if (!(await isAdminRequest())) throw new Error("دسترسی مجاز نیست.");
  if (!validRange(range.start, range.end, dayKey(new Date()))) throw new Error("بازه زمانی معتبر نیست.");
  return salesSeries(range);
}
export async function loadOrders(query: OrderQuery) {
  if (!(await isAdminRequest())) throw new Error("دسترسی مجاز نیست.");
  return recentOrders(query);
}
