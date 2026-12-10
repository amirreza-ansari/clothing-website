"use client";
import { useState, useEffect } from "react";
import Link from "next/link";
import { isProductList } from "@/lib/catalog/contracts";
import { fetchJson } from "@/lib/http";
import { productPath } from "@/lib/urls";
import { formatToman } from "@/lib/format";
import type { Product } from "@/types/product";
import ProductImage from "@/components/catalog/ProductImage";
const key = "lapiran-viewed";
function read(): string[] {
  try {
    const ids: unknown = JSON.parse(sessionStorage.getItem(key) || "[]");
    return Array.isArray(ids) ? ids.filter(id => typeof id === "string" && /^[a-f\d]{24}$/i.test(id)).slice(0,4) : [];
  } catch { return []; }
}
export function RememberView({ id }: { id: string }) {
  useEffect(() => {
    try { sessionStorage.setItem(key, JSON.stringify([id, ...read().filter(old => old !== id)].slice(0,4))); } catch {}
  }, [id]);
  return null;
}
export default function RecentlyViewed() {
  const [items,setItems] = useState<Product[]>([]);
  useEffect(() => {
    const ids = read();
    if (!ids.length) return;
    const controller = new AbortController();
    void fetchJson("/api/cart/products?ids=" + ids.join(","), isProductList, controller.signal)
      .then(rows => { if (!controller.signal.aborted) setItems(ids.flatMap(id => rows.filter(row => row._id === id))); }).catch(() => {});
    return () => controller.abort();
  }, []);
  if (!items.length) return null;
  return <section><div className="shop-heading"><h2>آخرین محصولات مشاهده‌شده</h2><button className="shop-text-link" onClick={() => { try {sessionStorage.removeItem(key);} catch {} setItems([]); }}>پاک کردن فهرست</button></div>
    <div className="shop-recent">{items.map(item => <Link key={item._id} href={productPath(item.slug)}><span className="relative size-16 shrink-0"><ProductImage compact src={item.images[0]} sizes="64px" alt=""/></span><span>{item.name}<small>{formatToman(item.finalPrice)}</small></span></Link>)}</div></section>;
}
