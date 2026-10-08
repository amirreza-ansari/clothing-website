import { cache } from "react";
import { notFound, permanentRedirect } from "next/navigation";
import ContentPage from "@/components/content/ContentPage";
import CategoryCatalog from "@/components/category/CategoryCatalog";
import JsonLd from "@/components/JsonLd";
import { getBrands } from "@/lib/brands";
import { brandKey } from "@/lib/brand-utils";
import { brandPath } from "@/lib/urls";
import { catalogPageData } from "@/lib/catalog/page-data";
import { breadcrumbSchema, collectionSchema, decodePageSegment, listingPolicy, pageMetadata, paginatedTitle, searchValues } from "@/lib/seo";

export const dynamic = "force-dynamic";
const findBrand = cache(async (slug: string) => {
  const brands = await getBrands();
  const brand = brands.find(item => item.active && brandKey(item.name) === brandKey(slug));
  if (!brand) notFound();
  return { brand, brands };
});

export async function generateMetadata({ params, searchParams }: PageProps<"/brand/[slug]">) {
  const { slug } = await params;
  const { brand } = await findBrand(slug);
  const sp = searchValues(await searchParams);
  const results = await catalogPageData(sp.toString(), undefined, brand.name);
  const policy = listingPolicy(brandPath(brand.name), sp);
  return pageMetadata({
    title: paginatedTitle(`خرید محصولات ${brand.label} | لپ ایران`, results.currentPage),
    description: `محصولات ${brand.label} در لپ ایران؛ قیمت، مشخصات، موجودی و گارانتی مدل‌های این برند را مقایسه کنید.`,
    ...policy, noindex: policy.noindex || results.totalCount === 0,
  });
}

export default async function BrandPage({ params, searchParams }: PageProps<"/brand/[slug]">) {
  const slug = decodePageSegment((await params).slug);
  if (slug === null) notFound();
  const { brand, brands } = await findBrand(slug);
  const sp = searchValues(await searchParams);
  const path = brandPath(brand.name);
  if (slug !== brandKey(brand.name)) permanentRedirect(`${path}${sp.size ? `?${sp}` : ""}`);
  const results = await catalogPageData(sp.toString(), undefined, brand.name);
  const title = `محصولات ${brand.label}`;
  return <ContentPage title={title} description={`مشخصات و قیمت محصولات ${brand.label} را بررسی کنید و پیش از سفارش، موجودی و شرایط گارانتی هر مدل را ببینید.`}>
    <JsonLd data={collectionSchema(listingPolicy(path, sp).path, title, results.products)} />
    <JsonLd data={breadcrumbSchema([{ label: "خانه", href: "/" }, { label: "برندها", href: "/brands" }, { label: brand.label }], path)} />
    <CategoryCatalog results={results} brands={brands} fixedBrand />
  </ContentPage>;
}
