import "server-only";
import { cache } from "react";
import { notFound } from "next/navigation";
import { listProducts } from "./list-products";
import { validPage } from "@/lib/seo";

// React cache is request-scoped: authenticated favorites are never shared across visitors.
export const catalogPageData = cache(async (query: string, categorySlug?: string, brand?: string, section?: string) => {
  const params = new URLSearchParams(query);
  const page = validPage(params);
  if (page === null) notFound();
  if (categorySlug) params.set("category", categorySlug);
  if (brand) params.set("brands", brand);
  if (section) {
    params.set("section", section);
    if (section === "deals" && !params.has("sort")) params.set("sort", "discount");
  }
  const result = await listProducts(params);
  if (page > Math.max(1, result.totalPages)) notFound();
  return result;
});
