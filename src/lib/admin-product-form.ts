import "server-only";

import { Types } from "mongoose";
import { connectDB } from "@/lib/db";
import { ProductModel } from "@/models/Product";
import { serializePricing } from "@/lib/pricing";
import { getSpecAttributes } from "@/lib/product-specs";
import type { AdminProductFormInitial } from "@/types/admin";
import type { ProductBadge, ProductBrand } from "@/types/product";

/** Only editable fields enter the form; database identity and history stay separate. */
export async function getAdminProductFormInitial(
  id: string,
  duplicate = false,
): Promise<AdminProductFormInitial | null> {
  if (!/^[a-f\d]{24}$/i.test(id) || !Types.ObjectId.isValid(id)) return null;
  await connectDB();
  const product = await ProductModel.findById(id).lean();
  if (!product) return null;

  let slug = product.slug;
  if (duplicate) {
    const base = `${product.slug}-copy`;
    slug = base;
    let suffix = 2;
    // Historical URLs belong to their original product too. Saving rechecks
    // availability, including copies opened concurrently in another tab.
    while (await ProductModel.exists({ $or: [{ slug }, { slugs: slug }] })) {
      slug = `${base}-${suffix++}`;
    }
  }

  const pricing = serializePricing(product.pricing);
  return {
    ...(duplicate ? {} : { _id: product._id.toString() }),
    name: product.name,
    description: product.description ?? "",
    seoTitle: product.seoTitle ?? "",
    seoDescription: product.seoDescription ?? "",
    slug,
    brand: product.brand as ProductBrand,
    categoryId: product.categoryId.toString(),
    pricingMode: pricing.mode,
    fixedPrice: pricing.mode === "fixed" ? Number(product.price ?? 0) : 0,
    currency: pricing.currency,
    foreignPrice: pricing.foreignPrice,
    markupPercent: pricing.markupPercent,
    roundingZeros: pricing.roundingZeros,
    discountPercent: Number(product.discountPercent ?? 0),
    stock: duplicate ? 0 : Number(product.stock ?? 0),
    images: (product.images ?? []).map(String),
    colors: (product.colors ?? []).map(String),
    specs: {
      attributes: getSpecAttributes(product.specs),
      cpu: product.specs.cpu,
      gpu: product.specs.gpu,
      ram: Number(product.specs.ram ?? 0),
      storage: product.specs.storage,
      screenSize: Number(product.specs.screenSize ?? 0),
    },
    warranty: product.warranty,
    badges: (product.badges ?? []) as ProductBadge[],
    rating: duplicate ? 0 : Number(product.rating ?? 0),
  };
}
