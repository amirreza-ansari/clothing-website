import "server-only";

import { matchesImageSignature } from "@/lib/image-signature";
import { NextResponse } from "next/server";
import { isAdminRequest } from "@/lib/admin-auth";
import { readProductImageFile } from "@/lib/admin-product-image";
import {
  ProductImageError,
  uploadProductImage,
  validateProductImageFile,
} from "@/lib/storage-helper";
import { getImageOptimizationSettings } from "@/lib/image-optimization";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (!(await isAdminRequest())) {
    return NextResponse.json(
      { error: "برای ادامه وارد حساب مدیریت شوید." },
      { status: 401 },
    );
  }

  try {
    const formData = await request.formData();
    const file = readProductImageFile(formData);
    validateProductImageFile(file);
    const header = new Uint8Array(await file.slice(0, 32).arrayBuffer());
    if (!matchesImageSignature(header, file.type))
      throw new ProductImageError("محتوای فایل با فرمت تصویر مطابقت ندارد.");
    const image = await uploadProductImage(
      file,
      file.name,
      "content",
      await getImageOptimizationSettings(),
    );

    return NextResponse.json({ image }, { status: 201 });
  } catch (error) {
    if (error instanceof ProductImageError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    console.error("Admin product image upload error:", error);
    return NextResponse.json(
      { error: "آپلود تصویر ممکن نشد. تنظیمات Liara Storage را بررسی کنید." },
      { status: 500 },
    );
  }
}
