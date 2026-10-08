import ContentPage from "@/components/content/ContentPage";
import CategoryCatalog from "@/components/category/CategoryCatalog";
import JsonLd from "@/components/JsonLd";
import { getBrands } from "@/lib/brands";
import { catalogPageData } from "@/lib/catalog/page-data";
import { breadcrumbSchema, collectionSchema, listingPolicy, pageMetadata, paginatedTitle, searchValues } from "@/lib/seo";

export const dynamic = "force-dynamic";
const title = "پیشنهادهای شگفت‌انگیز";
const description = "محصولات موجود با تخفیف در لپ ایران؛ قیمت نهایی، مشخصات و گارانتی هر کالا را پیش از خرید بررسی کنید.";

export async function generateMetadata({ searchParams }: PageProps<"/deals">) {
  const sp = searchValues(await searchParams);
  const results = await catalogPageData(sp.toString(), undefined, undefined, "deals");
  const policy = listingPolicy("/deals", sp);
  return pageMetadata({ title: paginatedTitle(`${title} | لپ ایران`, results.currentPage), description,
    ...policy, noindex: policy.noindex || results.totalCount === 0 });
}

export default async function DealsPage({ searchParams }: PageProps<"/deals">) {
  const sp = searchValues(await searchParams);
  const [results, brands] = await Promise.all([catalogPageData(sp.toString(), undefined, undefined, "deals"), getBrands()]);
  return <ContentPage title={title} description={description}>
    <JsonLd data={collectionSchema(listingPolicy("/deals", sp).path, title, results.products)} />
    <JsonLd data={breadcrumbSchema([{ label: "خانه", href: "/" }, { label: title }], "/deals")} />
    <CategoryCatalog results={results} brands={brands} defaultSort="discount" />
  </ContentPage>;
}
