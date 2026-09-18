import { notFound } from "next/navigation";
import { ReviewModel } from "@/models/Review";
import { UserModel } from "@/models/User";
import { CheckCircle2, ShieldCheck } from "lucide-react";
import Navbar from "@/components/landing/Navbar";
import Footer from "@/components/landing/Footer";
import ProductBreadcrumb from "@/components/product/ProductBreadcrumb";
import ProductGallery from "@/components/product/ProductGallery";
import ColorSelector from "@/components/product/ColorSelector";
import BuyBox from "@/components/product/BuyBox";
import TrustBar from "@/components/product/TrustBar";
import SpecsTable from "@/components/product/SpecsTable";
import ReviewSection from "@/components/product/ReviewSection";
import MobileBuyBar from "@/components/product/MobileBuyBar";
import { getSessionUserId } from "@/lib/auth";
import { isProductFavorite } from "@/lib/favorites";

import { getProductDetail } from "@/lib/catalog/product-detail";

export const dynamic = "force-dynamic";

interface ProductPageProps {
  params: Promise<{ slug: string }>;
}

export default async function ProductPage({ params }: ProductPageProps) {
  const { slug } = await params;
  const product = await getProductDetail(slug);
  if (!product) notFound();
  const userId = await getSessionUserId();
  const isFavorite = userId ? await isProductFavorite(userId, product._id) : false;
  const storedReviews = await ReviewModel.find({ productId: product._id, isApproved: true }).sort({ createdAt: -1 }).limit(20).lean();
  const authors = await UserModel.find({ _id: { $in: storedReviews.map((review) => review.userId) } }).select("name").lean();
  const authorNames = new Map(authors.map((author) => [String(author._id), author.name]));
  const reviews = storedReviews.map((review) => ({
    id: String(review._id), author: authorNames.get(String(review.userId)) || "کاربر فروشگاه",
    rating: review.rating, comment: review.comment, isVerified: false,
    timeAgo: new Intl.DateTimeFormat("fa-IR", { dateStyle: "medium" }).format(review.createdAt),
  }));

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
              {product.colors.length > 0 && <ColorSelector colors={product.colors} />}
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

          <ReviewSection reviews={reviews} rating={product.rating} />
        </section>

        <div className="h-20 lg:hidden" />
      </main>

      <Footer />
      <MobileBuyBar product={product} isFavorite={isFavorite} />
    </div>
  );
}
