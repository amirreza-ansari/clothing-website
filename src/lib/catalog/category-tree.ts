import "server-only";
import { cache } from "react";
import { connectDB } from "@/lib/db";
import { CategoryModel } from "@/models/Category";
import type { CategoryTree } from "@/types/category";

export const getCategoryTree = cache(async (): Promise<CategoryTree[]> => {
  await connectDB();
  const categories = await CategoryModel.find().sort({ order: 1 }).lean();
  const nodes = new Map<string, CategoryTree>(categories.map(category => [String(category._id), {
    _id: String(category._id), name: category.name, slug: category.slug,
    icon: category.icon ?? null, order: category.order, image: category.image ?? "",
    showOnHome: category.showOnHome ?? true, children: [],
  }]));
  const roots: CategoryTree[] = [];
  for (const category of categories) {
    const node = nodes.get(String(category._id))!;
    if (!category.parentId) roots.push(node);
    else nodes.get(String(category.parentId))?.children?.push(node);
  }
  return roots;
});
