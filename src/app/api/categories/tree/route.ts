import { NextResponse } from "next/server";
import { apiError } from "@/lib/api-error";
import { getCategoryTree } from "@/lib/catalog/category-tree";

export const dynamic = "force-dynamic";
export async function GET() {
  try { return NextResponse.json(await getCategoryTree()); }
  catch (error) { return apiError(error, "Categories tree"); }
}
