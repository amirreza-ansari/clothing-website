import { validateProductBrand } from "@/lib/brands";
import { apiError } from "@/lib/api-error";
import "server-only";

import { NextResponse } from "next/server";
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

export async function GET() {
  if (!(await isAdminRequest())) {
    return NextResponse.json({ error: "برای ادامه وارد حساب مدیریت شوید." }, { status: 401 });
  }

  try {
    await connectDB();
    const products = await ProductModel.find().sort({ createdAt: -1, _id: -1 }).lean();

    return NextResponse.json({
      products: products.map((product) =>
        serializeAdminProduct({
          ...product,
          _id: product._id,
          categoryId: product.categoryId,
          createdAt: product.createdAt,
          updatedAt: product.updatedAt,
          pricing: product.pricing,
        }),
      ),
    });
  } catch (error) {
    return apiError(error, "Admin products listing error:");
  }
}

export async function POST(request: Request) {
  if (!(await isAdminRequest())) {
    return NextResponse.json({ error: "برای ادامه وارد حساب مدیریت شوید." }, { status: 401 });
  }

  try {
    await connectDB();

    const body: unknown = await request.json();
    const input = parseAdminProductInput(body);
    await assertProductSlugAvailable(input.slug);

    const category = await CategoryModel.exists({ _id: input.categoryId });
    if (!category) {
      return NextResponse.json({ error: "دسته‌بندی یافت نشد." }, { status: 400 });
    }

    input.brand = await validateProductBrand(input.brand, input.categoryId);

    const { price, pricing } = await resolveProductPrice(input);
    const product = await ProductModel.create({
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
    });

    return NextResponse.json({ product: serializeAdminProduct(product) }, { status: 201 });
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
    return apiError(error, "Admin product creation error:");
  }
}
