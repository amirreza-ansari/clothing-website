import { Suspense } from "react";
import { notFound } from "next/navigation";
import Navbar from "@/components/landing/Navbar";
import Footer from "@/components/landing/Footer";
import CategoryBreadcrumb from "@/components/category/CategoryBreadcrumb";
import CategoryCatalog from "@/components/category/CategoryCatalog";
import ProductGridSkeleton from "@/components/category/ProductGridSkeleton";
import { connectDB } from "@/lib/db";
import { CategoryModel } from "@/models/Category";

export const dynamic = "force-dynamic";

interface CategoryPageProps {
  params: Promise<{ slug: string }>;
}

interface CategoryAncestor {
  name: string;
  slug: string;
}

async function getCategoryData(slug: string) {
  await connectDB();

  const category = await CategoryModel.findOne({ slug }).lean();
  if (!category) return null;

  const ancestors: CategoryAncestor[] = [];
  let parentId = category.parentId;

  while (parentId) {
    const parent = await CategoryModel.findById(parentId)
      .select("name slug parentId")
      .lean();
    if (!parent) break;

    ancestors.unshift({ name: parent.name, slug: parent.slug });
    parentId = parent.parentId;
  }

  return {
    name: category.name,
    slug: category.slug,
    ancestors,
  };
}

export default async function CategoryPage({ params }: CategoryPageProps) {
  const { slug } = await params;
  const category = await getCategoryData(slug);

  if (!category) {
    notFound();
  }

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <CategoryBreadcrumb
          ancestors={category.ancestors}
          currentName={category.name}
        />

        <div className="mb-6 mt-5">
          <h1 className="text-2xl font-extrabold text-foreground sm:text-3xl">
            {category.name}
          </h1>
          <p className="mt-2 text-sm leading-7 text-muted-foreground">
            انتخاب هوشمند لپ‌تاپ و تجهیزات جانبی از معتبرترین برندها
          </p>
        </div>

        <Suspense
          fallback={
            <div className="grid gap-6 lg:grid-cols-[280px_minmax(0,1fr)]">
              <div className="hidden h-96 animate-pulse rounded-2xl bg-muted lg:block" />
              <ProductGridSkeleton />
            </div>
          }
        >
          <CategoryCatalog categorySlug={category.slug} />
        </Suspense>
      </main>

      <Footer />
    </div>
  );
}
