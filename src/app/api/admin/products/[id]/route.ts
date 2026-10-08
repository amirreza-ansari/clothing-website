import { validateProductBrand } from "@/lib/brands";
import { apiError } from "@/lib/api-error";
import "server-only";

import { NextResponse } from "next/server";
import { Types } from "mongoose";
import { connectDB } from "@/lib/db";
import { CategoryModel } from "@/models/Category";
import { ProductModel } from "@/models/Product";
import { isAdminRequest } from "@/lib/admin-auth";
import { assertProductSlugAvailable } from "@/lib/product-slugs";
import {
  ProductInputError,
  parseAdminProductInput,
  resolveProductPrice,
  serializeAdminProduct,
} from "@/lib/product-admin";

export const dynamic = "force-dynamic";

interface AdminProductRouteContext {
  params: Promise<{ id: string }>;
}

function invalidId() {
  return NextResponse.json({ error: "شناسه محصول نامعتبر است." }, { status: 400 });
}

export async function GET(_request: Request, { params }: AdminProductRouteContext) {
  if (!(await isAdminRequest())) {
    return NextResponse.json({ error: "برای ادامه وارد حساب مدیریت شوید." }, { status: 401 });
  }

  const { id } = await params;
  if (!Types.ObjectId.isValid(id)) return invalidId();

  try {
    await connectDB();
    const product = await ProductModel.findById(id);
    if (!product) {
      return NextResponse.json({ error: "محصول یافت نشد." }, { status: 404 });
    }

    return NextResponse.json({ product: serializeAdminProduct(product) });
  } catch (error) {
    return apiError(error, "Admin product fetch error:");
  }
}

export async function PATCH(request: Request, { params }: AdminProductRouteContext) {
  if (!(await isAdminRequest())) {
    return NextResponse.json({ error: "برای ادامه وارد حساب مدیریت شوید." }, { status: 401 });
  }

  const { id } = await params;
  if (!Types.ObjectId.isValid(id)) return invalidId();

  try {
    await connectDB();

    const body: unknown = await request.json();
    const input = parseAdminProductInput(body);
    const category = await CategoryModel.exists({ _id: input.categoryId });
    if (!category) {
      return NextResponse.json({ error: "دسته‌بندی یافت نشد." }, { status: 400 });
    }

    const existing = await ProductModel.findById(id).select("slug brand categoryId").lean();
    if (!existing) return NextResponse.json({ error: "محصول یافت نشد." }, { status: 404 });
    await assertProductSlugAvailable(input.slug, id);
    input.brand = await validateProductBrand(input.brand, input.categoryId, existing);

    const { price, pricing } = await resolveProductPrice(input);
    const product = await ProductModel.findOneAndUpdate(
      { _id: id, slug: existing.slug, $expr: { $lte: [{ $ifNull: ["$reservedStock", 0] }, input.stock] } },
      {
        $addToSet: { slugs: { $each: [existing.slug, input.slug] } },
        $set: {
          name: input.name,
      ...(input.description !== undefined ? { description: input.description } : {}),
      ...(input.seoTitle !== undefined ? { seoTitle: input.seoTitle } : {}),
      ...(input.seoDescription !== undefined ? { seoDescription: input.seoDescription } : {}),
          slug: input.slug,
          brand: input.brand,
          price,
          pricing,
          discountPercent: input.discountPercent,
          stock: input.stock,
          images: input.images,
          colors: input.colors,
          categoryId: input.categoryId,
          specs: input.specs,
          warranty: input.warranty,
          badges: input.badges,
          rating: input.rating,
        },
      },
      { returnDocument: "after", runValidators: true },
    );

    if (!product) {
      return NextResponse.json({ error: "محصول تغییر کرده یا موجودی آن رزرو شده است؛ صفحه را تازه کنید و دوباره تلاش کنید." }, { status: 409 });
    }

    return NextResponse.json({ product: serializeAdminProduct(product) });
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === 11000) {
      return NextResponse.json({ error: "این نامک یا نشانی قبلی آن متعلق به محصول دیگری است." }, { status: 409 });
    }
    if (error instanceof ProductInputError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    if (error instanceof SyntaxError) {
      return NextResponse.json({ error: "اطلاعات ارسالی معتبر نیست." }, { status: 400 });
    }
    return apiError(error, "Admin product update error:");
  }
}

export async function DELETE(_request: Request, { params }: AdminProductRouteContext) {
  if (!(await isAdminRequest())) {
    return NextResponse.json({ error: "برای ادامه وارد حساب مدیریت شوید." }, { status: 401 });
  }

  const { id } = await params;
  if (!Types.ObjectId.isValid(id)) return invalidId();

  try {
    await connectDB();
    const product = await ProductModel.findOneAndDelete({ _id: id, $or: [{ reservedStock: 0 }, { reservedStock: { $exists: false } }] });
    if (!product) {
      return NextResponse.json({ error: "محصول یافت نشد یا موجودی آن در سفارش دیگری رزرو شده است." }, { status: 409 });
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    return apiError(error, "Admin product deletion error:");
  }
}
