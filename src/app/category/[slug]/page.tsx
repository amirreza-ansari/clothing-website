import { decodePageSegment } from "@/lib/seo";
import { cache } from "react";
import { catalogPageData } from "@/lib/catalog/page-data";
import { listingPolicy, pageMetadata, searchValues, breadcrumbSchema, paginatedTitle } from "@/lib/seo";
import JsonLd from "@/components/JsonLd";
import { getBrands, getBrandCategories } from "@/lib/brands";
import { notFound } from "next/navigation";
import Navbar from "@/components/landing/Navbar";
import Footer from "@/components/landing/Footer";
import CategoryBreadcrumb from "@/components/category/CategoryBreadcrumb";
import CategoryCatalog from "@/components/category/CategoryCatalog";
import CatalogHeading from "@/components/category/CatalogHeading";
import { getCategoryAncestors } from "@/lib/catalog/categories";
import { connectDB } from "@/lib/db";
import { CategoryModel } from "@/models/Category";

export const dynamic = "force-dynamic";

interface CategoryPageProps {
  params: Promise<{ slug: string }>;
  searchParams: PageProps<"/category/[slug]">["searchParams"];
}

const getCategoryData = cache(async (slug: string) => {
  await connectDB();

  const category = await CategoryModel.findOne({ slug }).lean();
  if (!category) return null;

  const ancestors = await getCategoryAncestors(category.parentId, new Set([String(category._id)]));

  return {
    description: category.description,
    seoTitle: category.seoTitle,
    seoDescription: category.seoDescription,
    name: category.name,
    slug: category.slug,
    ancestors,
    laptopFilters: [category.slug, ...ancestors.map((item) => item.slug)].includes("laptop"),
  };
});

export async function generateMetadata({ params, searchParams }: CategoryPageProps) {
  const { slug } = await params;
  const category = await getCategoryData(slug);
  if (!category) notFound();
  const sp = searchValues(await searchParams);
  const results = await catalogPageData(sp.toString(), slug);
  const policy = listingPolicy(`/category/${encodeURIComponent(slug)}`, sp);
  return pageMetadata({
    title: paginatedTitle(category.seoTitle || `خرید ${category.name} | لپ ایران`, results.currentPage),
    description: category.seoDescription || category.description?.replace(/\s+/g, " ").slice(0, 300) || `قیمت و مشخصات ${category.name} در لپ ایران؛ محصولات را مقایسه کنید و موجودی و گارانتی هر مدل را ببینید.`,
    ...policy, noindex: policy.noindex || results.totalCount === 0,
  });
}

export default async function CategoryPage({ params, searchParams }: CategoryPageProps) {
  const { slug: encodedSegment } = await params;
  const slug = decodePageSegment(encodedSegment);
  if (slug === null) notFound();
  const [category, brands, brandCategories] = await Promise.all([getCategoryData(slug), getBrands(), getBrandCategories()]);

  if (!category) {
    notFound();
  }

  const sp = searchValues(await searchParams);
  const results = await catalogPageData(sp.toString(), slug);
  const breadcrumb = [{ label: "خانه", href: "/" }, ...category.ancestors.map(item => ({ label: item.name, href: `/category/${encodeURIComponent(item.slug)}` })), { label: category.name }];
  return (
    <div className="min-h-screen bg-background">
      <JsonLd data={breadcrumbSchema(breadcrumb, `/category/${encodeURIComponent(slug)}`)} />
      <Navbar />

      <main className="mx-auto max-w-7xl px-4 pt-6 pb-24 sm:px-6 lg:px-8 lg:pb-12">
        <CategoryBreadcrumb
          ancestors={category.ancestors}
          currentName={category.name}
        />

        <CatalogHeading title={category.name} />
        {results.currentPage === 1 && category.description && <p className="mb-6 whitespace-pre-wrap text-sm leading-8 text-muted-foreground">{category.description}</p>}

          <CategoryCatalog results={results} brands={brands} brandCategories={brandCategories} categorySlug={category.slug} laptopFilters={category.laptopFilters} />
      </main>

      <Footer />
    </div>
  );
}
