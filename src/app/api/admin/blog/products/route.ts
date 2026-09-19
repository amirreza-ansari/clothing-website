import { NextResponse } from "next/server";
import { isAdminRequest } from "@/lib/admin-auth";
import { findBlogProducts, searchBlogProducts } from "@/lib/blog/products";

export const dynamic = "force-dynamic";
export async function GET(request: Request) {
  if (!(await isAdminRequest()))
    return NextResponse.json(
      { error: "برای جستجوی محصولات وارد حساب مدیریت شوید." },
      { status: 401 },
    );
  const params = new URL(request.url).searchParams;
  const id = params.get("id");
  const query = (params.get("q") ?? "").trim();
  if ((id !== null && !/^[a-f\d]{24}$/i.test(id)) || query.length > 120)
    return NextResponse.json(
      { error: "عبارت جستجو معتبر نیست." },
      { status: 400 },
    );
  try {
    const products = id
      ? await findBlogProducts([id])
      : await searchBlogProducts(query);
    return NextResponse.json(
      { products },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch {
    return NextResponse.json(
      { error: "دریافت محصولات انجام نشد. دوباره تلاش کنید." },
      { status: 503 },
    );
  }
}
