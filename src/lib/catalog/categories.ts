import "server-only";
import { CategoryModel } from "@/models/Category";

export async function getCategoryAncestors(parentId: unknown, visited = new Set<string>()) {
  const ancestors: { name: string; slug: string }[] = [];
  while (parentId) {
    const id = String(parentId);
    if (visited.has(id)) throw new Error("Category hierarchy contains a cycle.");
    visited.add(id);
    const parent = await CategoryModel.findById(parentId).select("name slug parentId").lean();
    if (!parent) break;
    ancestors.unshift({ name: parent.name, slug: parent.slug });
    parentId = parent.parentId;
  }
  return ancestors;
}
