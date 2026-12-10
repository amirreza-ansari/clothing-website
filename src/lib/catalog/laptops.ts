import "server-only";
import { Types } from "mongoose";
import { getCategoryTree } from "./category-tree";
import { serializeProduct } from "./serialize";
import { ProductModel } from "@/models/Product";
import { ensureFreshDynamicProductPrices } from "@/lib/pricing";
import { availableStockExpression } from "@/lib/payment-lifecycle";
import type { CategoryTree } from "@/types/category";
import type { Laptop } from "./laptop-fit";

function laptopIds(nodes: CategoryTree[], inherited = false): string[] {
  return nodes.flatMap(node => {
    const label = node.name + " " + node.slug;
    if (/جانبی|قطعات|accessor|parts|کیف|باتری|شارژر/i.test(label)) return [];
    const laptop = inherited || /^(?:لپ[\s‌-]*تاپ|نوت[\s‌-]*بوک|الترابوک)|\b(laptops?|notebooks?|ultrabooks?)\b/i.test(label);
    return [...(laptop ? [node._id] : []), ...laptopIds(node.children ?? [], laptop)];
  });
}
export async function availableLaptops(): Promise<Laptop[]> {
  const ids = laptopIds(await getCategoryTree()).map(id => new Types.ObjectId(id));
  if (!ids.length) return [];
  await ensureFreshDynamicProductPrices();
  const rows = await ProductModel.find({ categoryId: { $in: ids }, $expr: { $gt: [availableStockExpression, 0] } })
    .select("name slug brand colors price discountPercent pricing.roundingZeros images specs warranty").sort({ name: 1 }).lean();
  return rows.map(row => {
    const { slug, name, brand, colors, images, finalPrice, specs, warranty } = serializeProduct(row as unknown as Record<string, unknown>);
    return { slug, name, brand, colors, image: images[0] ?? "", finalPrice, specs, warranty };
  }).filter(item => item.finalPrice > 0);
}
