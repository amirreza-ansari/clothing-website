import type { CartProductInput } from "@/types/cart";
import type { ProductDetail } from "@/types/product-detail";

function getSpecValue(product: ProductDetail, labelPart: string): string {
  return product.specs.find((spec) => spec.label.includes(labelPart))?.value ?? "";
}

export function toCartProductInput(product: ProductDetail): CartProductInput {
  return {
    productId: product._id,
    slug: product.slug,
    name: product.name,
    englishName: product.englishName,
    brand: product.brand,
    image: product.images[0] ?? "",
    originalPrice: product.price,
    finalPrice: product.finalPrice,
    discountPercent: product.discountPercent,
    stock: product.stock,
    warranty: product.warranty,
    specs: {
      cpu: getSpecValue(product, "پردازنده"),
      ram:
        getSpecValue(product, "حافظه رم") || getSpecValue(product, "رم"),
      storage:
        getSpecValue(product, "حافظه داخلی") ||
        getSpecValue(product, "حافظه"),
      gpu: getSpecValue(product, "کارت گرافیک"),
      screenSize: getSpecValue(product, "صفحه نمایش"),
    },
  };
}

interface CatalogProduct {
  _id: string;
  slug: string;
  name: string;
  brand: string;
  price: number;
  finalPrice: number;
  discountPercent: number;
  stock: number;
  images: string[];
  warranty: string;
  specs: {
    cpu: string;
    gpu?: string;
    ram: number | string;
    storage: string;
    screenSize: number | string;
  };
}

function formatCatalogRam(ram: number | string): string {
  if (!ram) return "";
  return typeof ram === "number" ? `${ram}GB` : ram;
}

function formatCatalogScreenSize(screenSize: number | string): string {
  if (!screenSize) return "";
  return typeof screenSize === "number" ? `${screenSize}"` : screenSize;
}

export function toCartProductInputFromProduct(
  product: CatalogProduct,
): CartProductInput {
  return {
    productId: product._id,
    slug: product.slug,
    name: product.name,
    englishName: `${product.brand} ${product.specs.cpu}`,
    brand: product.brand,
    image: product.images[0] ?? "",
    originalPrice: product.price,
    finalPrice: product.finalPrice,
    discountPercent: product.discountPercent,
    stock: product.stock,
    warranty: product.warranty,
    specs: {
      cpu: product.specs.cpu,
      ram: formatCatalogRam(product.specs.ram),
      storage: product.specs.storage,
      gpu: product.specs.gpu ?? "Integrated Graphics",
      screenSize: formatCatalogScreenSize(product.specs.screenSize),
    },
  };
}
