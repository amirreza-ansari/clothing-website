import "server-only";

import { NextResponse } from "next/server";
import { Types } from "mongoose";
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

interface AdminProductRouteContext {
  params: Promise<{ id: string }>;
}

function invalidId() {
  return NextResponse.json({ error: "Invalid product id" }, { status: 400 });
}

export async function GET(_request: Request, { params }: AdminProductRouteContext) {
  if (!(await isAdminRequest())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  if (!Types.ObjectId.isValid(id)) return invalidId();

  try {
    await connectDB();
    const product = await ProductModel.findById(id);
    if (!product) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }

    return NextResponse.json({ product: serializeAdminProduct(product) });
  } catch (error) {
    console.error("Admin product fetch error:", error);
    return NextResponse.json({ error: "Failed to fetch product" }, { status: 500 });
  }
}

export async function PATCH(request: Request, { params }: AdminProductRouteContext) {
  if (!(await isAdminRequest())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  if (!Types.ObjectId.isValid(id)) return invalidId();

  try {
    await connectDB();

    const body: unknown = await request.json();
    const input = parseAdminProductInput(body);
    const category = await CategoryModel.exists({ _id: input.categoryId });
    if (!category) {
      return NextResponse.json({ error: "Category not found" }, { status: 400 });
    }

    const { price, pricing } = await resolveProductPrice(input);
    const product = await ProductModel.findByIdAndUpdate(
      id,
      {
        $set: {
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
        },
      },
      { new: true, runValidators: true },
    );

    if (!product) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }

    return NextResponse.json({ product: serializeAdminProduct(product) });
  } catch (error) {
    if (error instanceof ProductInputError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    if (error instanceof SyntaxError) {
      return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
    }
    console.error("Admin product update error:", error);
    return NextResponse.json({ error: "Failed to update product" }, { status: 500 });
  }
}

export async function DELETE(_request: Request, { params }: AdminProductRouteContext) {
  if (!(await isAdminRequest())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  if (!Types.ObjectId.isValid(id)) return invalidId();

  try {
    await connectDB();
    const product = await ProductModel.findByIdAndDelete(id);
    if (!product) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Admin product deletion error:", error);
    return NextResponse.json({ error: "Failed to delete product" }, { status: 500 });
  }
}
