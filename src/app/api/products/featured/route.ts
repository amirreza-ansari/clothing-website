import { NextResponse } from "next/server";
import { apiError } from "@/lib/api-error";
import { featuredProducts } from "@/lib/catalog/featured";

export const dynamic = "force-dynamic";
export async function GET(request: Request) {
  try {
    const params = new URL(request.url).searchParams;
    return NextResponse.json(await featuredProducts(params.get("section") || "popular", Number(params.get("limit") ?? 12)));
  } catch (error) { return apiError(error, "Featured products"); }
}
