import "server-only";

import { NextResponse } from "next/server";
import { isAdminRequest } from "@/lib/admin-auth";
import {
  readPreviousImageReference,
  readProductImageFile,
} from "@/lib/admin-product-image";
import {
  ProductImageError,
  replaceProductImage,
  validateProductImageFile,
} from "@/lib/storage-helper";
import { getImageOptimizationSettings } from "@/lib/image-optimization";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (!(await isAdminRequest())) {
    return NextResponse.json({ error: "برای ادامه وارد حساب مدیریت شوید." }, { status: 401 });
  }

  try {
    const formData = await request.formData();
    const file = readProductImageFile(formData);
    validateProductImageFile(file);
    const previousReference = readPreviousImageReference(formData);
    const image = await replaceProductImage(
      file,
      file.name,
      previousReference ?? undefined,
      await getImageOptimizationSettings(),
    );

    return NextResponse.json({ image }, { status: 201 });
  } catch (error) {
    if (error instanceof ProductImageError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    console.error("Admin product image replace error:", error);
    return NextResponse.json(
      { error: "به‌روزرسانی تصویر ممکن نشد." },
      { status: 500 },
    );
  }
}
