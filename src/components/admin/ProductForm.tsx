"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  PRODUCT_BADGES,
  type ProductBadge,
  type ProductBrand,
  type ProductPricingCurrency,
  type ProductPricingMode,
} from "@/types/product";
import type {
  AdminCategoryOption,
  AdminPricingStatus,
  AdminProductFormInitial,
} from "@/types/admin";
import { formatToman } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ProductImageManager } from "@/components/admin/ProductImageManager";
import { Package, ImagePlus, ListChecks, Wallet, Palette, CheckCircle2 } from "lucide-react";
import type { Brand, BrandCategory } from "@/types/brand";
import { brandMatchesCategory } from "@/lib/brand-utils";
import BrandPicker from "@/components/admin/BrandPicker";
import FeatureEditor, { type Feature } from "@/components/admin/FeatureEditor";
import ProductColorPicker from "@/components/admin/ProductColorPicker";
import ProductBlogGenerator from "@/components/admin/blog/ProductBlogGenerator";

interface ProductFormState {
  name: string;
  slug: string;
  brand: ProductBrand;
  categoryId: string;
  pricingMode: ProductPricingMode;
  fixedPrice: string;
  currency: ProductPricingCurrency;
  foreignPrice: string;
  markupPercent: string;
  discountPercent: string;
  stock: string;
  rating: string;
  warranty: string;
  cpu: string;
  gpu: string;
  ram: string;
  storage: string;
  screenSize: string;
  attributes: Feature[];
  images: string[];
  colors: string[];
  badges: ProductBadge[];
}

const EMPTY_STATE: ProductFormState = {
  name: "",
  slug: "",
  brand: "",
  categoryId: "",
  pricingMode: "fixed",
  fixedPrice: "",
  currency: "USD",
  foreignPrice: "",
  markupPercent: "0",
  discountPercent: "0",
  stock: "0",
  rating: "0",
  warranty: "",
  cpu: "",
  gpu: "",
  ram: "",
  storage: "",
  screenSize: "",
  attributes: [],
  images: [],
  colors: [],
  badges: [],
};

function toFormState(initial?: AdminProductFormInitial): ProductFormState {
  if (!initial) return EMPTY_STATE;

  return {
    name: initial.name,
    slug: initial.slug,
    brand: initial.brand,
    categoryId: initial.categoryId,
    pricingMode: initial.pricingMode,
    fixedPrice: initial.fixedPrice ? String(initial.fixedPrice) : "",
    currency: initial.currency ?? "USD",
    foreignPrice: initial.foreignPrice ? String(initial.foreignPrice) : "",
    markupPercent: String(initial.markupPercent),
    discountPercent: String(initial.discountPercent),
    stock: String(initial.stock),
    rating: String(initial.rating),
    warranty: initial.warranty,
    cpu: initial.specs.cpu,
    gpu: initial.specs.gpu,
    ram: initial.specs.ram ? String(initial.specs.ram) : "",
    storage: initial.specs.storage,
    screenSize: initial.specs.screenSize ? String(initial.specs.screenSize) : "",
    attributes: initial.specs.attributes ?? [],
    images: initial.images,
    colors: initial.colors,
    badges: initial.badges,
  };
}

function parseNumber(value: string): number {
  if (!value.trim()) return 0;
  return Number(value);
}

export function ProductForm({
  categories,
  brands,
  brandCategories,
  initial,
}: {
  categories: AdminCategoryOption[];
  brands: Brand[];
  brandCategories: BrandCategory[];
  initial?: AdminProductFormInitial;
}) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [laptopSpecs, setLaptopSpecs] = useState(Boolean(initial?.specs.cpu || initial?.specs.gpu));
  const [state, setState] = useState<ProductFormState>(() => toFormState(initial));
  const [submitting, setSubmitting] = useState(false);
  const [savedId, setSavedId] = useState(initial?._id);
  const [generationBusy, setGenerationBusy] = useState(false);
  const [imagesUploading, setImagesUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fxStatus, setFxStatus] = useState<AdminPricingStatus | null>(null);
  const [fxError, setFxError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    async function loadPricingStatus() {
      try {
        const response = await fetch("/api/admin/pricing", {
          cache: "no-store",
          signal: controller.signal,
        });
        const data = (await response.json()) as AdminPricingStatus;
        if (!response.ok) throw new Error("Pricing status failed");
        setFxStatus(data);
      } catch {
        if (!controller.signal.aborted) {
          setFxError("نرخ زنده در حال حاضر در دسترس نیست.");
        }
      }
    }

    loadPricingStatus();
    return () => controller.abort();
  }, []);

  function updateField<K extends keyof ProductFormState>(
    field: K,
    value: ProductFormState[K],
  ) {
    setState((current) => ({ ...current, [field]: value }));
  }

  function toggleBadge(badge: ProductBadge) {
    setState((current) => ({
      ...current,
      badges: current.badges.includes(badge)
        ? current.badges.filter((item) => item !== badge)
        : [...current.badges, badge],
    }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting || generationBusy || imagesUploading) return;
    if (await saveProduct()) {
      router.push("/admin/products");
      router.refresh();
    }
  }

  async function saveProduct() {
    if (submitting || imagesUploading || !formRef.current?.reportValidity()) return;
    if (!state.attributes.length && !laptopSpecs) {
      setError("حداقل یک ویژگی برای محصول اضافه کنید یا مشخصات لپ‌تاپ را فعال کنید.");
      document.getElementById("product-features")?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    setSubmitting(true);
    setError(null);

    const payload = {
      name: state.name,
      slug: state.slug,
      brand: state.brand,
      categoryId: state.categoryId,
      pricingMode: state.pricingMode,
      fixedPrice: state.pricingMode === "fixed" ? parseNumber(state.fixedPrice) : 0,
      currency: state.pricingMode === "dynamic" ? state.currency : null,
      foreignPrice:
        state.pricingMode === "dynamic" ? parseNumber(state.foreignPrice) : 0,
      markupPercent:
        state.pricingMode === "dynamic" ? parseNumber(state.markupPercent) : 0,
      discountPercent: parseNumber(state.discountPercent),
      stock: parseNumber(state.stock),
      images: state.images,
      colors: state.colors,
      specs: {
        attributes: state.attributes,
        cpu: laptopSpecs ? state.cpu : "",
        gpu: laptopSpecs ? state.gpu : "",
        ram: laptopSpecs ? parseNumber(state.ram) : 0,
        storage: laptopSpecs ? state.storage : "",
        screenSize: laptopSpecs ? parseNumber(state.screenSize) : 0,
      },
      warranty: state.warranty,
      badges: state.badges,
      rating: parseNumber(state.rating),
    };

    try {
      const response = await fetch(
        savedId ? `/api/admin/products/${savedId}` : "/api/admin/products",
        {
          method: savedId ? "PATCH" : "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(payload),
        },
      );
      const data = (await response.json().catch(() => ({}))) as { error?: string; product?: { _id: string; updatedAt: string } };

      if (!response.ok) {
        setError(data.error ?? "خطایی هنگام ذخیره محصول رخ داد.");
        return;
      }

      if (!data.product) throw new Error("Missing saved product");
      setSavedId(data.product._id);
      // Keep the current route tree while generation runs. A reload of this
      // recovery URL redirects to the saved product rather than creating again.
      if (!savedId) window.history.replaceState(null, "", `/admin/products/new?savedProduct=${data.product._id}`);
      return { id: data.product._id, version: data.product.updatedAt };
    } catch {
      setError("ارتباط با سرور برقرار نشد.");
    } finally {
      setSubmitting(false);
    }
  }

  const liveRate =
    state.pricingMode === "dynamic"
      ? (fxStatus?.rates[state.currency] ?? null)
      : null;
  const previewPrice =
    liveRate !== null && Number.isFinite(parseNumber(state.foreignPrice))
      ? Math.round(
          parseNumber(state.foreignPrice) *
            liveRate *
            (1 + (parseNumber(state.markupPercent) || 0) / 100),
        )
      : null;

  const availableBrands = brands.filter((brand) =>
    (brand.active && brandMatchesCategory(brand, state.categoryId, brandCategories))
    || (initial?.brand === brand.name && initial.categoryId === state.categoryId));
  const completed = [Boolean(state.name && state.categoryId && state.brand), state.images.length > 0,
    state.attributes.some((f) => f.label.trim() && f.value.trim()) || Boolean(state.cpu && state.gpu && state.storage),
    state.pricingMode === "fixed" ? state.fixedPrice !== "" : Boolean(state.foreignPrice)].filter(Boolean).length;
  const inputClass = "w-full rounded-lg border border-input bg-card px-3 py-2.5 text-base";
  return (
    <form ref={formRef} onSubmit={handleSubmit} className="space-y-6 pb-8 text-right">
      <div className="overflow-hidden rounded-2xl border border-primary/20 bg-gradient-to-l from-primary/10 via-card to-card p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4"><div><p className="text-lg font-black">{state.name || "محصول بعدی فروشگاه شما"}</p><p className="mt-2 text-sm text-muted-foreground">از انتخاب دسته‌بندی تا رنگ و ویژگی‌ها؛ همه‌چیز در یک صفحه.</p></div><span className="flex items-center gap-2 rounded-full bg-card px-4 py-2 text-sm text-primary"><CheckCircle2 className="size-4" />{completed.toLocaleString("fa-IR")} از ۴ بخش تکمیل شده</span></div>
        <div className="mt-5 h-1.5 overflow-hidden rounded-full bg-primary/10"><div className="h-full rounded-full bg-primary transition-all" style={{ width: `${completed * 25}%` }} /></div>
        <nav aria-label="بخش‌های فرم محصول" className="mt-5 flex flex-wrap gap-2">{[
          { id: "product-basics", label: "اطلاعات اصلی", icon: Package },
          { id: "product-pricing", label: "قیمت و موجودی", icon: Wallet },
          { id: "product-features", label: "ویژگی‌ها", icon: ListChecks },
          { id: "product-images", label: "تصاویر", icon: ImagePlus },
          { id: "product-colors", label: "رنگ‌ها", icon: Palette },
        ].map(({ id, label, icon: Icon }) => <a key={id} href={`#${id}`} className="flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-2 text-xs font-bold hover:border-primary hover:text-primary"><Icon className="size-4" />{label}</a>)}</nav>
      </div>
      {error ? (
        <div role="alert" className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm font-medium text-destructive">
          {error}
        </div>
      ) : null}

      <fieldset disabled={submitting || generationBusy} className="grid min-w-0 items-start gap-6 lg:grid-cols-2">
      <Card id="product-basics" className="scroll-mt-6 lg:col-span-2">
        <CardHeader>
          <CardTitle>اطلاعات اصلی محصول</CardTitle>
          <CardDescription>نام، اسلاگ، برند و دسته‌بندی محصول را مشخص کنید.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-5 sm:grid-cols-2">
          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="name">نام محصول</Label>
            <Input
              id="name"
              value={state.name}
              onChange={(event) => updateField("name", event.target.value)}
              placeholder="مثلاً لپ‌تاپ ایسوس ROG Strix G16"
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="slug">اسلاگ</Label>
            <Input
              id="slug"
              dir="ltr"
              value={state.slug}
              onChange={(event) => updateField("slug", event.target.value)}
              placeholder="asus-rog-strix-g16"
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="categoryId">دسته‌بندی</Label>
            <select
              id="categoryId"
              className={inputClass}
              value={state.categoryId}
              onChange={(event) => {
                const categoryId = event.target.value;
                setState((current) => ({ ...current, categoryId, brand: brands.some((b) => b.name === current.brand && ((b.active && brandMatchesCategory(b, categoryId, brandCategories)) || (initial?.brand === b.name && initial.categoryId === categoryId))) ? current.brand : "" }));
              }}
              required
            >
              <option value="">انتخاب دسته‌بندی</option>
              {categories.map((category) => (
                <option key={category.value} value={category.value}>
                  {category.label}
                </option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-2"><BrandPicker brands={availableBrands} value={state.brand} onChange={(brand) => updateField("brand", brand)} /></div>
        </CardContent>
      </Card>

      <Card id="product-pricing" className="scroll-mt-6">
        <CardHeader>
          <CardTitle>قیمت‌گذاری</CardTitle>
          <CardDescription>
            قیمت ثابت تومانی یا قیمت پویا بر اساس نرخ لحظه‌ای دلار/درهم.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="grid gap-2 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => updateField("pricingMode", "fixed")}
              className={`rounded-xl border px-4 py-3 text-sm font-bold transition-colors ${
                state.pricingMode === "fixed"
                  ? "border-primary bg-primary/10 text-primary"
                  : "border-border bg-card text-muted-foreground hover:bg-muted"
              }`}
            >
              قیمت ثابت (تومان)
            </button>
            <button
              type="button"
              onClick={() => updateField("pricingMode", "dynamic")}
              className={`rounded-xl border px-4 py-3 text-sm font-bold transition-colors ${
                state.pricingMode === "dynamic"
                  ? "border-primary bg-primary/10 text-primary"
                  : "border-border bg-card text-muted-foreground hover:bg-muted"
              }`}
            >
              قیمت پویا (نرخ ارز زنده)
            </button>
          </div>

          {state.pricingMode === "fixed" ? (
            <div className="space-y-2">
              <Label htmlFor="fixedPrice">قیمت ثابت (تومان)</Label>
              <Input
                id="fixedPrice"
                type="number"
                min="0"
                step="1"
                dir="ltr"
                className="text-left"
                value={state.fixedPrice}
                onChange={(event) => updateField("fixedPrice", event.target.value)}
                placeholder="125000000"
                required
              />
            </div>
          ) : (
            <div className="grid gap-5 sm:grid-cols-3">
              <div className="space-y-2">
                <Label htmlFor="currency">ارز مبنا</Label>
                <select
                  id="currency"
                  className={inputClass}
                  value={state.currency}
                  onChange={(event) =>
                    updateField("currency", event.target.value as ProductPricingCurrency)
                  }
                >
                  <option value="USD">دلار آمریکا (USD)</option>
                  <option value="AED">درهم امارات (AED)</option>
                </select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="foreignPrice">قیمت ارزی</Label>
                <Input
                  id="foreignPrice"
                  type="number"
                  min="0"
                  step="0.01"
                  dir="ltr"
                  className="text-left"
                  value={state.foreignPrice}
                  onChange={(event) => updateField("foreignPrice", event.target.value)}
                  placeholder="1200"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="markupPercent">درصد سود</Label>
                <Input
                  id="markupPercent"
                  type="number"
                  min="0"
                  max="1000"
                  step="0.01"
                  dir="ltr"
                  className="text-left"
                  value={state.markupPercent}
                  onChange={(event) => updateField("markupPercent", event.target.value)}
                />
              </div>

              <div className="rounded-xl border border-primary/15 bg-primary/5 p-4 sm:col-span-3">
                <div className="text-sm font-bold text-foreground">پیش‌نمایش قیمت پویا</div>
                {liveRate !== null && previewPrice !== null ? (
                  <div className="mt-2 text-lg font-black text-primary">
                    {formatToman(previewPrice)}
                  </div>
                ) : (
                  <div className="mt-2 text-sm text-muted-foreground">
                    {fxError ?? "در حال دریافت نرخ زنده..."}
                  </div>
                )}
                {liveRate !== null ? (
                  <div className="mt-1 text-xs text-muted-foreground" dir="ltr">
                    1 {state.currency} = {liveRate.toLocaleString("en-US")}
                  </div>
                ) : null}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>فروش و موجودی</CardTitle>
          <CardDescription>تخفیف، موجودی، گارانتی و امتیاز محصول.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-5 sm:grid-cols-3">
          <div className="space-y-2">
            <Label htmlFor="discountPercent">درصد تخفیف</Label>
            <Input
              id="discountPercent"
              type="number"
              min="0"
              max="100"
              dir="ltr"
              className="text-left"
              value={state.discountPercent}
              onChange={(event) => updateField("discountPercent", event.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="stock">موجودی</Label>
            <Input
              id="stock"
              type="number"
              min="0"
              step="1"
              dir="ltr"
              className="text-left"
              value={state.stock}
              onChange={(event) => updateField("stock", event.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="rating">امتیاز (۰ تا ۵)</Label>
            <Input
              id="rating"
              type="number"
              min="0"
              max="5"
              step="0.1"
              dir="ltr"
              className="text-left"
              value={state.rating}
              onChange={(event) => updateField("rating", event.target.value)}
            />
          </div>

          <div className="space-y-2 sm:col-span-3">
            <Label htmlFor="warranty">گارانتی</Label>
            <Input
              id="warranty"
              value={state.warranty}
              onChange={(event) => updateField("warranty", event.target.value)}
              placeholder="۱۸ ماه گارانتی سازگار ارقام"
              required
            />
          </div>
        </CardContent>
      </Card>

      <Card id="product-features" className="scroll-mt-6 lg:col-span-2">
        <CardHeader>
          <CardTitle>ویژگی‌های محصول</CardTitle>
          <CardDescription>هر نوع محصول را با ویژگی‌های دلخواه معرفی کنید. یک الگو انتخاب کنید یا ویژگی‌ها را خودتان بسازید.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-5 sm:grid-cols-2">
          <div className="sm:col-span-2"><FeatureEditor value={state.attributes} onChange={(attributes) => updateField("attributes", attributes)} /></div>
          <label className="flex items-center gap-3 rounded-xl border border-border p-4 text-sm font-bold sm:col-span-2"><input type="checkbox" checked={laptopSpecs} onChange={(e) => setLaptopSpecs(e.target.checked)} />مشخصات تخصصی لپ‌تاپ و رایانه</label>
          {laptopSpecs && <>
          <div className="space-y-2">
            <Label htmlFor="cpu">پردازنده</Label>
            <Input
              id="cpu"
              dir="ltr"
              value={state.cpu}
              onChange={(event) => updateField("cpu", event.target.value)}
              placeholder="Intel Core i7-13650HX"
              required={!state.attributes.length}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="gpu">کارت گرافیک</Label>
            <Input
              id="gpu"
              dir="ltr"
              value={state.gpu}
              onChange={(event) => updateField("gpu", event.target.value)}
              placeholder="NVIDIA RTX 4060"
              required={!state.attributes.length}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="ram">حافظه رم (گیگابایت)</Label>
            <Input
              id="ram"
              type="number"
              min="0"
              step="1"
              dir="ltr"
              className="text-left"
              value={state.ram}
              onChange={(event) => updateField("ram", event.target.value)}
              required={!state.attributes.length}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="storage">حافظه داخلی</Label>
            <Input
              id="storage"
              value={state.storage}
              onChange={(event) => updateField("storage", event.target.value)}
              placeholder="۱ ترابایت SSD NVMe"
              required={!state.attributes.length}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="screenSize">اندازه صفحه نمایش (اینچ)</Label>
            <Input
              id="screenSize"
              type="number"
              min="0"
              step="0.1"
              dir="ltr"
              className="text-left"
              value={state.screenSize}
              onChange={(event) => updateField("screenSize", event.target.value)}
              required={!state.attributes.length}
            />
          </div>
          </>}
        </CardContent>
      </Card>

      <Card id="product-images" className="scroll-mt-6 lg:col-span-2">
        <CardHeader>
          <CardTitle>تصاویر محصول</CardTitle>
          <CardDescription>
            تصاویر واضح از زوایای مختلف اضافه کنید. اولین تصویر در فهرست محصولات نمایش داده می‌شود.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <ProductImageManager
            images={state.images}
            onChange={(images) => updateField("images", images)}
            disabled={submitting}
            onUploadingChange={setImagesUploading}
          />
        </CardContent>
      </Card>

      <Card id="product-colors" className="scroll-mt-6 lg:col-span-2">
        <CardHeader>
          <CardTitle>رنگ‌ها و نشان‌ها</CardTitle>
          <CardDescription>رنگ واقعی محصول را از تصویر بردارید یا با انتخاب‌گر رنگ اضافه کنید.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <ProductColorPicker images={state.images} colors={state.colors} onChange={(colors) => updateField("colors", colors)} />

          <div className="space-y-2">
            <Label>نشان‌های محصول</Label>
            <div className="flex flex-wrap gap-2">
              {PRODUCT_BADGES.map((badge) => (
                <button
                  key={badge}
                  type="button"
                  onClick={() => toggleBadge(badge)}
                  className={`rounded-full border px-3 py-1.5 text-xs font-bold transition-colors ${
                    state.badges.includes(badge)
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-card text-muted-foreground hover:bg-muted"
                  }`}
                >
                  {badge}
                </button>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      </fieldset>
      <ProductBlogGenerator productId={savedId} disabled={submitting || imagesUploading}
        onSave={saveProduct} onBusyChange={setGenerationBusy} />
      <div className="sticky bottom-3 z-20 flex flex-wrap items-center justify-end gap-3 rounded-2xl border border-border bg-card/95 p-4 shadow-xl backdrop-blur">
        <div className="me-auto hidden sm:block"><p className="text-sm font-bold">{state.name || "محصول جدید"}</p><p className="mt-1 text-xs text-muted-foreground">{state.pricingMode === "fixed" && state.fixedPrice ? formatToman(parseNumber(state.fixedPrice)) : previewPrice !== null ? formatToman(previewPrice) : "اطلاعات را تکمیل و ذخیره کنید"}</p></div>
        <Button
          type="button"
          variant="outline"
          onClick={() => router.push("/admin/products")}
          disabled={submitting || generationBusy}
        >
          انصراف
        </Button>
        <Button type="submit" disabled={submitting || imagesUploading || generationBusy}>
          {submitting
            ? "در حال ذخیره..."
            : imagesUploading
              ? "در حال آپلود تصاویر..."
              : savedId
                ? "به‌روزرسانی محصول"
                : "ایجاد محصول"}
        </Button>
      </div>
    </form>
  );
}
