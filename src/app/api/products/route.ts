import { NextResponse } from "next/server";
import { listProducts } from "@/lib/catalog/list-products";
import { apiError } from "@/lib/api-error";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    return NextResponse.json(await listProducts(new URL(request.url).searchParams));
  } catch (error) {
    return apiError(error, "Products listing");
  }
}
