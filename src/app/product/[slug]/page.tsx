import { CheckCircle2, ShieldCheck } from "lucide-react";
import Navbar from "@/components/landing/Navbar";
import Footer from "@/components/landing/Footer";
import ProductBreadcrumb from "@/components/product/ProductBreadcrumb";
import ProductGallery from "@/components/product/ProductGallery";
import ColorSelector from "@/components/product/ColorSelector";
import BuyBox from "@/components/product/BuyBox";
import TrustBar from "@/components/product/TrustBar";
import SpecsTable from "@/components/product/SpecsTable";
import FaqAccordion from "@/components/product/FaqAccordion";
import ReviewSection from "@/components/product/ReviewSection";
import MobileBuyBar from "@/components/product/MobileBuyBar";
import { connectDB } from "@/lib/db";
import { getSessionUserId } from "@/lib/auth";
import { isProductFavorite } from "@/lib/favorites";
import { CategoryModel } from "@/models/Category";
import { ProductModel } from "@/models/Product";
import { ensureFreshDynamicProductPrices } from "@/lib/pricing";
import { demoFaqs, demoProduct, demoReviews } from "@/data/product-demo";
import type {
  BreadcrumbItem,
  ProductColor,
  ProductDetail,
  SpecItem,
} from "@/types/product-detail";

export const dynamic = "force-dynamic";

interface ProductPageProps {
  params: Promise<{ slug: string }>;
}

function getDemoProduct(slug: string): ProductDetail {
  return {
    ...demoProduct,
    _id: slug,
    slug,
  };
}

async function getBreadcrumbs(
  productName: string,
  categoryId: unknown,
): Promise<BreadcrumbItem[]> {
  const fallback = demoProduct.breadcrumbs;

  if (!categoryId) return fallback;

  try {
    const category = await CategoryModel.findById(categoryId)
      .select("name slug parentId")
      .lean();

    if (!category) return fallback;

    const ancestors: BreadcrumbItem[] = [];
    let parentId = category.parentId;

    while (parentId) {
      const parent = await CategoryModel.findById(parentId)
        .select("name slug parentId")
        .lean();
      if (!parent) break;

      ancestors.unshift({
        label: parent.name,
        href: `/category/${parent.slug}`,
      });
      parentId = parent.parentId;
    }

    return [
      { label: "خانه", href: "/" },
      ...ancestors,
      { label: category.name, href: `/category/${category.slug}` },
      { label: productName },
    ];
  } catch {
    return fallback;
  }
}

function toSpecItems(specs: unknown): SpecItem[] {
  if (!specs || typeof specs !== "object") return demoProduct.specs;

  const productSpecs = specs as Record<string, unknown>;
  const specsTable: SpecItem[] = [
    {
      label: "پردازنده (CPU)",
      value: typeof productSpecs.cpu === "string" ? productSpecs.cpu : "—",
    },
    {
      label: "کارت گرافیک",
      value: typeof productSpecs.gpu === "string" ? productSpecs.gpu : "—",
    },
    {
      label: "صفحه نمایش",
      value:
        typeof productSpecs.screenSize === "number"
          ? `${productSpecs.screenSize}"`
          : "—",
    },
    {
      label: "حافظه رم",
      value: typeof productSpecs.ram === "number" ? `${productSpecs.ram}GB` : "—",
    },
    {
      label: "حافظه داخلی",
      value:
        typeof productSpecs.storage === "string" ? productSpecs.storage : "—",
    },
  ];

  return specsTable;
}

function toProductColors(colors: unknown): ProductColor[] {
  if (!Array.isArray(colors) || colors.length === 0) return demoProduct.colors;

  return colors.map((value, index) => ({
    name: String(value),
    value:
      typeof value === "string" && value.startsWith("#")
        ? value
        : demoProduct.colors[index % demoProduct.colors.length]?.value ?? "#94a3b8",
  }));
}

function mapProduct(
  product: Record<string, unknown>,
  breadcrumbs: BreadcrumbItem[],
): ProductDetail {
  const price = Number(product.price ?? demoProduct.price);
  const discountPercent = Number(product.discountPercent ?? 0);
  const finalPrice = Math.round(price * (1 - discountPercent / 100));
  const specs = toSpecItems(product.specs);
  const images = Array.isArray(product.images)
    ? product.images.map((image) => String(image))
    : [];
  const productName = String(product.name ?? demoProduct.name);
  const brand = String(product.brand ?? demoProduct.brand);

  return {
    _id: String(product._id ?? demoProduct._id),
    slug: String(product.slug ?? demoProduct.slug),
    name: productName,
    englishName: productName,
    brand,
    price,
    finalPrice,
    discountPercent,
    stock: Number(product.stock ?? 0),
    images,
    colors: toProductColors(product.colors),
    warranty: String(product.warranty ?? demoProduct.warranty),
    seller: demoProduct.seller,
    rating: Number(product.rating ?? demoProduct.rating),
    highlights: specs.slice(0, 4),
    specs,
    breadcrumbs,
  };
}

async function getProductDetail(slug: string): Promise<ProductDetail> {
  try {
    await connectDB();
    await ensureFreshDynamicProductPrices();
    const product = await ProductModel.findOne({ slug }).lean();

    if (!product) return getDemoProduct(slug);

    const breadcrumbs = await getBreadcrumbs(
      String(product.name ?? demoProduct.name),
      product.categoryId,
    );

    return mapProduct(product as unknown as Record<string, unknown>, breadcrumbs);
  } catch {
    return getDemoProduct(slug);
  }
}

export default async function ProductPage({ params }: ProductPageProps) {
  const { slug } = await params;
  const product = await getProductDetail(slug);
  const userId = await getSessionUserId();
  let isFavorite = false;

  if (userId) {
    try {
      isFavorite = await isProductFavorite(userId, product._id);
    } catch {
      isFavorite = false;
    }
  }

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:pb-6">
        <ProductBreadcrumb items={product.breadcrumbs} />

        <section className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1.15fr)_minmax(0,380px)]">
          <div className="order-2 lg:order-1">
            <div className="flex items-start gap-3">
              <div
                className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-primary text-xl font-black tracking-[0.12em] text-primary-foreground shadow-card"
                dir="ltr"
              >
                {product.brand}
              </div>

              <div className="min-w-0">
                <h1 className="text-xl font-black leading-8 text-foreground sm:text-2xl">
                  {product.name}
                </h1>
                <p
                  className="mt-1 text-xs font-semibold text-muted-foreground"
                  dir="ltr"
                >
                  {product.englishName}
                </p>
              </div>
            </div>

            <ul className="mt-5 grid gap-2.5 sm:grid-cols-2">
              {product.highlights.map((highlight) => (
                <li
                  key={highlight.label}
                  className="flex min-w-0 items-center gap-2 rounded-xl bg-muted px-3 py-2.5"
                >
                  <CheckCircle2 className="size-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                  <span className="shrink-0 text-xs font-bold text-muted-foreground">
                    {highlight.label}:
                  </span>
                  <span
                    className="truncate text-xs font-extrabold text-foreground"
                    dir="ltr"
                  >
                    {highlight.value}
                  </span>
                </li>
              ))}
            </ul>

            <div className="mt-5 flex items-center gap-3 rounded-xl border border-primary/15 bg-primary/10 p-4 text-primary">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10">
                <ShieldCheck className="size-5" />
              </div>
              <div>
                <div className="text-[11px] font-bold opacity-80">کارت گارانتی</div>
                <div className="mt-0.5 text-sm font-black">{product.warranty}</div>
              </div>
            </div>

            <div className="mt-5">
              <ColorSelector colors={product.colors} />
            </div>
          </div>

          <div className="order-1 lg:order-2">
            <ProductGallery
              images={product.images}
              name={product.name}
              brand={product.brand}
            />
          </div>

          <div className="order-3">
            <BuyBox product={product} isFavorite={isFavorite} />
          </div>
        </section>

        <TrustBar />
        <SpecsTable specs={product.specs} />

        <section className="mt-8 grid items-start gap-6 lg:grid-cols-2">
          <FaqAccordion faqs={demoFaqs} />
          <ReviewSection reviews={demoReviews} rating={product.rating} />
        </section>

        <div className="h-20 lg:hidden" />
      </main>

      <Footer />
      <MobileBuyBar product={product} isFavorite={isFavorite} />
    </div>
  );
}
