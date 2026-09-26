import { NextResponse } from "next/server";
import { Types } from "mongoose";
import { isAdminRequest } from "@/lib/admin-auth";
import { connectDB } from "@/lib/db";
import { CategoryModel } from "@/models/Category";
import { resolveCategoryIds, FINAL_PRICE_EXPRESSION } from "@/lib/catalog/list-products";
import { discoverCatalogFilters } from "@/lib/catalog/facets";
import { apiError } from "@/lib/api-error";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await isAdminRequest())) return NextResponse.json({ error: "برای ادامه وارد حساب مدیریت شوید." }, { status: 401 });
  const { id } = await params;
  if (!Types.ObjectId.isValid(id)) return NextResponse.json({ error: "شناسه معتبر نیست." }, { status: 400 });
  try {
    await connectDB();
    const category = await CategoryModel.findById(id).select("slug").lean();
    if (!category) return NextResponse.json({ error: "دسته‌بندی یافت نشد." }, { status: 404 });
    const ids = await resolveCategoryIds(category.slug);
    const meta = await discoverCatalogFilters({ categoryId: { $in: ids ?? [] } }, FINAL_PRICE_EXPRESSION);
    return NextResponse.json(meta, { headers: { "Cache-Control": "no-store" } });
  } catch (error) { return apiError(error, "Category filter discovery"); }
}
