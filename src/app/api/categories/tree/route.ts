import "server-only";
import { apiError } from "@/lib/api-error";
import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { CategoryModel } from "@/models/Category";

export const dynamic = "force-dynamic";

interface CategoryTree {
  _id: string;
  name: string;
  slug: string;
  icon: string | null;
  order: number;
  image: string;
  showOnHome: boolean;
  children?: CategoryTree[];
}

export async function GET() {
  try {
    await connectDB();

    const categories = await CategoryModel.find({}).sort({ order: 1 }).lean();

    const categoryMap = new Map<string, CategoryTree>();
    const roots: CategoryTree[] = [];

    categories.forEach((cat) => {
      categoryMap.set(cat._id.toString(), {
        _id: cat._id.toString(),
        name: cat.name,
        slug: cat.slug,
        icon: cat.icon ?? null,
        order: cat.order,
        image: cat.image ?? "",
        showOnHome: cat.showOnHome ?? true,
        children: [],
      });
    });

    categories.forEach((cat) => {
      const node = categoryMap.get(cat._id.toString())!;
      if (cat.parentId) {
        const parent = categoryMap.get(cat.parentId.toString());
        if (parent) {
          parent.children = parent.children || [];
          parent.children.push(node);
        }
      } else {
        roots.push(node);
      }
    });

    return NextResponse.json(roots);
  } catch (error) {
    return apiError(error, "Categories tree");
  }
}
