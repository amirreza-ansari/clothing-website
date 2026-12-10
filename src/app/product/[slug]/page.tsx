import { RememberView } from "@/components/landing/RecentlyViewed";
import { decodePageSegment } from "@/lib/seo";
import { cache } from "react";
import { legacyProductGuides } from "@/lib/product-redirects";
import { pageMetadata, productDescription, productSchema, breadcrumbSchema } from "@/lib/seo";
import JsonLd from "@/components/JsonLd";
import { notFound, permanentRedirect } from "next/navigation";
import { productPath, brandPath } from "@/lib/urls";
import { getBrands } from "@/lib/brands";
import { brandKey } from "@/lib/brand-utils";
import Link from "next/link";
import { ReviewModel } from "@/models/Review";
import { UserModel } from "@/models/User";
import { ArrowLeft, BookOpen, ShieldCheck, Star } from "lucide-react";
import Navbar from "@/components/landing/Navbar";
import Footer from "@/components/landing/Footer";
import ProductBreadcrumb from "@/components/product/ProductBreadcrumb";
import ProductGallery from "@/components/product/ProductGallery";
import ProductShare from "@/components/product/ProductShare";
import ColorSelector from "@/components/product/ColorSelector";
import BuyBox from "@/components/product/BuyBox";
import TrustBar from "@/components/product/TrustBar";
import SpecsTable from "@/components/product/SpecsTable";
import ReviewSection from "@/components/product/ReviewSection";
import ReviewForm from "@/components/product/ReviewForm";
import { Types } from "mongoose";
import MobileBuyBar from "@/components/product/MobileBuyBar";
import { getSessionUserId } from "@/lib/auth";
import { getFavoriteProductIds } from "@/lib/favorites";
import { getSimilarProducts } from "@/lib/catalog/similar-products";
import SimilarProducts from "@/components/product/SimilarProducts";

import { getProductDetail } from "@/lib/catalog/product-detail";
import { productPosts, findPost } from "@/lib/blog/data";
import { ArticleCard } from "@/components/blog/BlogUI";
import { formatNumber } from "@/lib/format";

export const dynamic = "force-dynamic";

interface ProductPageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ reviewsPage?: string }>;
}

const resolveProductPage = cache(async (slug: string) => {
  const product = await getProductDetail(slug);
  const guideSlug = legacyProductGuides.get(slug);
  if (!product && guideSlug) {
    const guide = await findPost(guideSlug);
    if (guide) permanentRedirect(`/blog/${encodeURIComponent(guide.slug)}`);
  }
  if (!product) notFound();
  if (product.slug !== slug) permanentRedirect(productPath(product.slug));
  return product;
});

export async function generateMetadata({ params }: ProductPageProps) {
  const product = await resolveProductPage((await params).slug);
  return {
    ...pageMetadata({ title: product.seoTitle || `خرید ${product.name} | لپ ایران`, description: productDescription(product), path: productPath(product.slug), image: product.images[0] }),
    other: { product_id: product._id },
  };
}

export default async function ProductPage({ params, searchParams }: ProductPageProps) {
  const { slug: encodedSegment } = await params;
  const slug = decodePageSegment(encodedSegment);
  if (slug === null) notFound();
  const product = await resolveProductPage(slug);
  const [userId, articles, brands] = await Promise.all([getSessionUserId(), productPosts(product._id), getBrands()]);
  const brand = brands.find(item => item.active && brandKey(item.name) === brandKey(product.brand));
  const favoriteProductIds = new Set(userId ? await getFavoriteProductIds(userId) : []);
  const isFavorite = favoriteProductIds.has(product._id);
  const similarProducts = await getSimilarProducts(product._id, favoriteProductIds);
  const categoryHref = product.breadcrumbs.at(-2)?.href;
  const rawPage = Number((await searchParams).reviewsPage);
  const requestedPage = Number.isSafeInteger(rawPage) && rawPage > 0 ? Math.min(rawPage, 100000) : 1;
  const publicFilter = { productId: new Types.ObjectId(product._id), isApproved: true, isDeleted: { $ne: true } };
  const [buckets, ownReview] = await Promise.all([
    ReviewModel.aggregate<{ _id: number; count: number }>([
      { $match: publicFilter }, { $group: { _id: "$rating", count: { $sum: 1 } } },
    ]),
    userId ? ReviewModel.findOne({ productId: product._id, userId }).select("isApproved isRejected isDeleted").lean() : null,
  ]);
  const reviewCount = buckets.reduce((sum, bucket) => sum + bucket.count, 0);
  const reviewRating = reviewCount ? Math.round(buckets.reduce((sum, bucket) => sum + bucket._id * bucket.count, 0) / reviewCount * 10) / 10 : 0;
  const reviewPage = Math.min(requestedPage, Math.max(1, Math.ceil(reviewCount / 20)));
  const storedReviews = await ReviewModel.find(publicFilter).sort({ createdAt: -1, _id: -1 }).skip((reviewPage - 1) * 20).limit(20).lean();
  const authors = await UserModel.find({ _id: { $in: storedReviews.map((review) => review.userId) } }).select("name").lean();
  const authorNames = new Map(authors.map((author) => [String(author._id), author.name]));
  const reviews = storedReviews.map((review) => ({
    id: String(review._id), author: authorNames.get(String(review.userId)) || "کاربر فروشگاه",
    rating: review.rating, comment: review.comment, isVerified: false,
    timeAgo: new Intl.DateTimeFormat("fa-IR", { dateStyle: "medium" }).format(review.createdAt),
  }));

  return (
    <div className="min-h-screen bg-background pb-[calc(5rem+env(safe-area-inset-bottom))] lg:pb-0">
      <JsonLd data={productSchema(product, reviewCount, reviewRating)} />
      <RememberView id={product._id} />
      <JsonLd data={breadcrumbSchema(product.breadcrumbs, productPath(product.slug))} />
      <Navbar />

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:pb-6">
        <ProductBreadcrumb items={product.breadcrumbs} />

        <div className="mt-4 mb-4 border-b border-border pb-4 sm:mt-6 sm:mb-7 sm:pb-6">
          <div className="mb-3 flex flex-wrap items-center gap-3">
            <Link href={brand ? brandPath(brand.name) : `/products?brands=${encodeURIComponent(product.brand.toLowerCase())}`} className="rounded-lg border border-primary/15 bg-primary/5 px-3 py-1.5 text-xs font-bold text-primary" dir="auto">{brand?.label ?? product.brand}</Link>
            {reviewRating > 0 && <span className="flex items-center gap-1.5 text-xs text-muted-foreground"><Star className="size-4 fill-amber-400 text-amber-400" />{formatNumber(reviewRating)} از ۵</span>}
            <ProductShare name={product.name} slug={product.slug} />
          </div>
          <h1 className="max-w-4xl text-lg font-black leading-relaxed tracking-tight sm:text-3xl sm:leading-relaxed">{product.name}</h1>
        </div>

        <section aria-label="معرفی محصول" className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)_310px]">
          <div className="min-w-0">
            <ProductGallery images={product.images} name={product.name} brand={product.brand} />
          </div>
          <div className="min-w-0 rounded-3xl border border-border/70 bg-card p-5 sm:p-6">
            <div className="flex items-center justify-between gap-2"><h2 className="text-base font-extrabold">در یک نگاه</h2><a href="#specs" className="text-xs font-semibold text-primary">همه مشخصات</a></div>
            <ul className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-1 sm:gap-3">
              {product.highlights.map((highlight) => (
                <li
                  key={highlight.label}
                  className="flex min-w-0 flex-col gap-1.5 rounded-xl bg-muted/60 px-3 py-2.5 sm:px-4 sm:py-3"
                >
                  <span className="shrink-0 text-xs font-bold text-muted-foreground">
                    {highlight.label}:
                  </span>
                  <span
                    className="break-words text-xs font-semibold leading-6 sm:text-sm text-foreground"
                    dir="auto"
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
            {articles.length > 0 && <a href="#product-articles" className="mt-5 flex items-center gap-2 rounded-xl border border-primary/20 p-3 text-xs font-bold leading-6 text-primary"><BookOpen className="size-4 shrink-0" />پیش از خرید، نقد و بررسی این محصول را بخوانید<ArrowLeft className="mr-auto size-4 shrink-0" /></a>}
          </div>

          <div className="min-w-0 lg:col-span-2 xl:sticky xl:top-44 xl:col-span-1">
            <BuyBox product={product} isFavorite={isFavorite} />
          </div>
        </section>

        <TrustBar />
        <nav aria-label="بخش‌های محصول" className="mt-8 flex gap-6 overflow-x-auto border-b border-border pb-4 text-sm font-bold">
          <a href="#specs" className="shrink-0 text-primary">مشخصات فنی</a>
          {articles.length > 0 && <a href="#product-articles" className="shrink-0 text-muted-foreground hover:text-primary">نقد و بررسی</a>}
          <a href="#product-reviews" className="shrink-0 text-muted-foreground hover:text-primary">دیدگاه کاربران</a>
          {similarProducts.length > 0 && <a href="#similar-products" className="shrink-0 text-muted-foreground hover:text-primary">محصولات مشابه</a>}
        </nav>
        {product.description && <section className="my-8 rounded-2xl border border-border p-5"><h2 className="mb-3 text-lg font-bold">معرفی {product.name}</h2><p className="whitespace-pre-wrap text-sm leading-8">{product.description}</p></section>}
        <SpecsTable key={product._id} specs={product.specs} />

        {articles.length > 0 && <section id="product-articles" className="mt-10 scroll-mt-48 rounded-3xl border border-primary/15 bg-primary/5 p-5 sm:p-7">
          <div className="mb-6 flex items-start gap-3"><span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary"><BookOpen className="size-5" /></span><div><h2 className="text-lg font-black">بیشتر بخوانید، دقیق‌تر انتخاب کنید</h2><p className="mt-1 text-sm leading-7 text-muted-foreground">نقد و بررسی و راهنماهای مرتبط با این محصول در مجله لپ ایران</p></div></div>
          <div className="grid gap-4 lg:grid-cols-2">{articles.map((post) => <ArticleCard key={post.id} post={post} category="مرتبط با این محصول" />)}</div>
        </section>}

        <SimilarProducts products={similarProducts} categoryHref={categoryHref?.startsWith("/category/") ? categoryHref : undefined} />

        <section id="product-reviews" className="mt-10 scroll-mt-48">

          <ReviewSection reviews={reviews} rating={reviewRating} totalCount={reviewCount} counts={Object.fromEntries(buckets.map((bucket) => [bucket._id, bucket.count]))}>
            <ReviewForm productId={product._id} signedIn={Boolean(userId)} status={ownReview ? ownReview.isDeleted || ownReview.isRejected ? "rejected" : ownReview.isApproved ? "approved" : "pending" : null} />
          </ReviewSection>
          {reviewCount > 20 && <nav aria-label="صفحه‌بندی دیدگاه‌ها" className="mt-4 flex items-center justify-between gap-4 text-sm">
            {reviewPage > 1 ? <Link className="font-bold text-primary" href={`${productPath(product.slug)}?reviewsPage=${reviewPage - 1}#product-reviews`}>دیدگاه‌های قبلی</Link> : <span />}
            <span className="text-muted-foreground">صفحه {reviewPage.toLocaleString("fa-IR")} از {Math.ceil(reviewCount / 20).toLocaleString("fa-IR")}</span>
            {reviewPage * 20 < reviewCount ? <Link className="font-bold text-primary" href={`${productPath(product.slug)}?reviewsPage=${reviewPage + 1}#product-reviews`}>دیدگاه‌های بعدی</Link> : <span />}
          </nav>}
        </section>

      </main>

      <Footer />
      <MobileBuyBar product={product} isFavorite={isFavorite} />
    </div>
  );
}
