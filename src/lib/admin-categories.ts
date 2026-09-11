import "server-only";

import { connectDB } from "@/lib/db";
import { CategoryModel } from "@/models/Category";
import type { AdminCategoryOption } from "@/types/admin";

/**
 * Flattens the three-level category tree into select options for the
 * product creation/edit dashboard. The label prefix keeps the hierarchy
 * visible without requiring a nested `<optgroup>` implementation.
 */
export async function getAdminCategoryOptions(): Promise<AdminCategoryOption[]> {
  await connectDB();

  const categories = await CategoryModel.find({}).sort({ order: 1 }).lean();
  const byId = new Map<string, (typeof categories)[number]>();

  for (const category of categories) {
    byId.set(category._id.toString(), category);
  }

  const options: AdminCategoryOption[] = [];
  const visited = new Set<string>();

  function walk(categoryId: string, depth: number): void {
    if (visited.has(categoryId) || depth > 3) return;
    visited.add(categoryId);

    for (const category of categories) {
      if (category.parentId?.toString() !== categoryId) continue;

      const label = `${"– ".repeat(Math.max(depth, 0))}${category.name}`;
      options.push({
        value: category._id.toString(),
        label,
        depth,
      });
      walk(category._id.toString(), depth + 1);
    }
  }

  for (const category of categories) {
    if (!category.parentId) {
      options.push({
        value: category._id.toString(),
        label: category.name,
        depth: 0,
      });
      walk(category._id.toString(), 1);
    }
  }

  return options;
}
