import "server-only";

import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { CategoryModel } from "@/models/Category";
import { ProductModel } from "@/models/Product";
import { isAdminRequest } from "@/lib/admin-auth";
import {
  ProductInputError,
  parseAdminProductInput,
  resolveProductPrice,
  serializeAdminProduct,
} from "@/lib/product-admin";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!(await isAdminRequest())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    await connectDB();
    const products = await ProductModel.find().sort({ updatedAt: -1 }).lean();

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
    console.error("Admin products listing error:", error);
    return NextResponse.json({ error: "Failed to fetch products" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  if (!(await isAdminRequest())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    await connectDB();

    const body: unknown = await request.json();
    const input = parseAdminProductInput(body);

    const category = await CategoryModel.exists({ _id: input.categoryId });
    if (!category) {
      return NextResponse.json({ error: "Category not found" }, { status: 400 });
    }

    const { price, pricing } = await resolveProductPrice(input);
    const product = await ProductModel.create({
      name: input.name,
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
    if (error instanceof ProductInputError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    if (error instanceof SyntaxError) {
      return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
    }
    console.error("Admin product creation error:", error);
    return NextResponse.json({ error: "Failed to create product" }, { status: 500 });
  }
}
