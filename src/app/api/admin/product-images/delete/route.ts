import "server-only";

import { NextResponse } from "next/server";
import { isAdminRequest } from "@/lib/admin-auth";
import {
  deleteProductImage,
  ProductImageError,
} from "@/lib/storage-helper";

export const dynamic = "force-dynamic";

export async function DELETE(request: Request) {
  if (!(await isAdminRequest())) {
    return NextResponse.json({ error: "برای ادامه وارد حساب مدیریت شوید." }, { status: 401 });
  }

  try {
    const body: unknown = await request.json();
    const reference =
      body && typeof body === "object" && "key" in body
        ? String((body as { key?: unknown }).key ?? "")
        : "";
    const result = await deleteProductImage(reference);

    return NextResponse.json(result);
  } catch (error) {
    if (error instanceof ProductImageError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    if (error instanceof SyntaxError) {
      return NextResponse.json({ error: "اطلاعات ارسالی معتبر نیست." }, { status: 400 });
    }

    console.error("Admin product image delete error:", error);
    return NextResponse.json(
      { error: "حذف تصویر ممکن نشد." },
      { status: 500 },
    );
  }
}
