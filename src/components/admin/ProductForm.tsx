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
import { mentorAuthRequired, mentorSuccess } from "@/lib/mentor/events";
import { formatToman } from "@/lib/format";
import { calculateDynamicPrice, calculateFinalPrice, roundProductPrice } from "@/lib/price-rounding";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ProductImageManager } from "@/components/admin/ProductImageManager";
import { ProductAiImages } from "@/components/admin/ProductAiImages";
import { Package, ImagePlus, ListChecks, Wallet, Palette, CheckCircle2, Sparkles, LoaderCircle, Undo2 } from "lucide-react";
import type { ProductAiResult, ProductPageImportResult } from "@/types/product-ai";
import { productImageSourceUrl } from "@/lib/product-image-url";
import type { Brand, BrandCategory } from "@/types/brand";
import { brandMatchesCategory } from "@/lib/brand-utils";
import BrandPicker from "@/components/admin/BrandPicker";
import FeatureEditor, { type Feature } from "@/components/admin/FeatureEditor";
import ProductColorPicker from "@/components/admin/ProductColorPicker";
import ProductBlogGenerator from "@/components/admin/blog/ProductBlogGenerator";

interface ProductFormState {
  description: string;
  seoTitle: string;
  seoDescription: string;
  name: string;
  slug: string;
  brand: ProductBrand;
  categoryId: string;
  pricingMode: ProductPricingMode;
  fixedPrice: string;
  roundingZeros: number;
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
  description: "", seoTitle: "", seoDescription: "",
  name: "",
  slug: "",
  brand: "",
  categoryId: "",
  pricingMode: "fixed",
  fixedPrice: "",
  roundingZeros: 0,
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
    description: initial.description ?? "",
    seoTitle: initial.seoTitle ?? "",
    seoDescription: initial.seoDescription ?? "",
    name: initial.name,
    slug: initial.slug,
    brand: initial.brand,
    categoryId: initial.categoryId,
    pricingMode: initial.pricingMode,
    fixedPrice: initial.fixedPrice ? String(initial.fixedPrice) : "",
    roundingZeros: initial.roundingZeros ?? 0,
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
  const savedIdRef = useRef(initial?._id);
  const savingRef = useRef(false);
  const [generationBusy, setGenerationBusy] = useState(false);
  const [manualImagesUploading, setImagesUploading] = useState(false);
  const [aiImageImporting, setAiImageImporting] = useState(false);
  const imagesUploading = manualImagesUploading || aiImageImporting;
  const [aiImageSearch, setAiImageSearch] = useState<{ id: number; description: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [fxStatus, setFxStatus] = useState<AdminPricingStatus | null>(null);
  const [fxError, setFxError] = useState<string | null>(null);
  const [aiDescription, setAiDescription] = useState("");
  const [aiProductUrl, setAiProductUrl] = useState("");
  const [importSource, setImportSource] = useState<string | null>(null);
  const [imageProgress, setImageProgress] = useState<string | null>(null);
  const [failedPageImages, setFailedPageImages] = useState<string[]>([]);
  const importedPageImages = useRef(new Map<string, string>());
  const [searchAiImages, setSearchAiImages] = useState(true);
  const [aiBusy, setAiBusy] = useState<"autofill" | "slug" | "import" | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiNotice, setAiNotice] = useState<string | null>(null);
  const [aiWarnings, setAiWarnings] = useState<string[]>([]);
  const [beforeAi, setBeforeAi] = useState<{ state: ProductFormState; laptopSpecs: boolean; restoreImages?: boolean } | null>(null);
  const aiController = useRef<AbortController | null>(null);

  useEffect(() => () => aiController.current?.abort(), []);

  async function copyPageImages(urls: string[], controller: AbortController) {
    const failed: string[] = [];
    let copied = 0;
    for (const [index, url] of [...new Set(urls)].entries()) {
      if (controller.signal.aborted) break;
      setImageProgress(`در حال ذخیره تصویر ${(index + 1).toLocaleString("fa-IR")} از ${urls.length.toLocaleString("fa-IR")}...`);
      try {
        let stored = importedPageImages.current.get(url);
        if (stored && !state.images.includes(stored)) stored = undefined;
        if (!stored) {
          const response = await fetch("/api/admin/product-images/import", {
            method: "POST", headers: { "Content-Type": "application/json" },
            signal: AbortSignal.any([controller.signal, AbortSignal.timeout(60000)]),
            body: JSON.stringify({ url }),
          });
          const data = await response.json() as { image?: { url: string }; error?: string };
          if (!response.ok || !data.image?.url) throw new Error(data.error || "ذخیره تصویر انجام نشد.");
          stored = data.image.url;
          importedPageImages.current.set(url, stored);
        }
        if (controller.signal.aborted) break;
        const image = stored;
        setState((current) => ({ ...current, images: [...new Set([...current.images, image])] }));
        copied++;
      } catch {
        if (!controller.signal.aborted) failed.push(url);
      }
    }
    if (!controller.signal.aborted) {
      setFailedPageImages(failed);
      setImageProgress(null);
      setAiNotice(`اطلاعات صفحه وارد فرم شد و ${copied.toLocaleString("fa-IR")} تصویر به گالری اضافه شد. مشخصات و تصاویر را بررسی و سپس محصول را ذخیره کنید.`);
    }
  }

  async function retryPageImages() {
    if (aiController.current || submitting || generationBusy || imagesUploading || !failedPageImages.length) return;
    const controller = new AbortController();
    aiController.current = controller;
    setAiBusy("import");
    try { await copyPageImages(failedPageImages, controller); }
    finally {
      aiController.current = null;
      if (!controller.signal.aborted) setAiBusy(null);
    }
  }

  async function generateWithAi(mode: "autofill" | "slug" | "import") {
    if (aiController.current || submitting || generationBusy || imagesUploading) return;
    if (mode === "import" && !productImageSourceUrl(aiProductUrl.trim())) {
      setAiError("نشانی کامل صفحه محصول را با https وارد کنید.");
      return;
    }
    const description = mode === "autofill" ? aiDescription.trim() : JSON.stringify({
      name: state.name.slice(0, 300), brand: state.brand,
      category: categories.find((c) => c.value === state.categoryId)?.label,
      ...(laptopSpecs ? { cpu: state.cpu.slice(0, 300), gpu: state.gpu.slice(0, 300), ram: state.ram, storage: state.storage.slice(0, 300), screenSize: state.screenSize } : {}),
      attributes: state.attributes.slice(0, 6),
    });
    if ((mode === "autofill" && !description) || (mode === "slug" && !state.name.trim())) return;
    const controller = new AbortController();
    aiController.current = controller;
    setAiBusy(mode);
    setAiError(null);
    setAiNotice(null);
    setAiWarnings([]);
    try {
      const response = await fetch(mode === "import" ? "/api/admin/products/ai/import" : "/api/admin/products/ai", {
        method: "POST", headers: { "Content-Type": "application/json" },
        signal: AbortSignal.any([controller.signal, AbortSignal.timeout(mode === "import" ? 90000 : 60000)]),
        body: JSON.stringify({ ...(mode === "import" ? { url: aiProductUrl.trim() } : { mode, description }), ...(savedId ? { productId: savedId } : {}) }),
      });
      const data = await response.json() as ProductAiResult & Partial<ProductPageImportResult> & { error?: string };
      if (response.status === 401) mentorAuthRequired();
      if (!response.ok) throw new Error(data.error || "تکمیل هوشمند انجام نشد.");
      if (!data.fields || !Array.isArray(data.warnings) || (mode === "slug" && !data.fields.slug))
        throw new Error("پاسخ هوش مصنوعی معتبر نبود. دوباره تلاش کنید.");
      if (mode === "import" && (!Array.isArray(data.images) || !productImageSourceUrl(data.sourceUrl)))
        throw new Error("پاسخ دریافت محصول معتبر نبود. دوباره تلاش کنید.");
      if (controller.signal.aborted) return;
      setAiWarnings(data.warnings);
      if (mode === "slug") {
        updateField("slug", data.fields.slug!);
        setAiNotice("اسلاگ ساخته شد؛ آن را بررسی و سپس محصول را ذخیره کنید.");
      } else {
        setBeforeAi({ state, laptopSpecs, restoreImages: mode === "import" });
        setFailedPageImages([]);
        setImportSource(mode === "import" ? data.sourceUrl! : null);
        setState((current) => {
          const next = { ...current,
            ...(mode === "import" ? { name: "", slug: "", brand: "", categoryId: "", warranty: "", cpu: "", gpu: "", ram: "", storage: "", screenSize: "", attributes: [] } : {}),
            ...data.fields, images: current.images, colors: current.colors };
          if (!brands.some((b) => b.name === next.brand && ((b.active && brandMatchesCategory(b, next.categoryId, brandCategories))
            || (initial?.brand === b.name && initial.categoryId === next.categoryId)))) next.brand = "";
          return next;
        });
        const hasSpecs = ["cpu", "gpu", "ram", "storage", "screenSize"].some((key) => key in data.fields);
        if (mode === "import" || hasSpecs) setLaptopSpecs(hasSpecs);
        if (mode === "import") {
          setAiImageSearch(null);
          await copyPageImages(data.images!.filter((url) => productImageSourceUrl(url)).slice(0, 20), controller);
          if (!controller.signal.aborted) mentorSuccess("product-import", formRef.current);
          return;
        }
        const imageDescription = [data.fields.name, data.fields.brand, data.fields.slug].filter(Boolean).join(" · ").slice(0, 1000);
        const findImages = searchAiImages && Boolean(imageDescription);
        setAiImageSearch(findImages ? { id: Date.now(), description: imageDescription } : null);
        setAiNotice(findImages
          ? "اطلاعات پیشنهادی وارد فرم شد. تصاویر محصول هم جستجو می‌شوند؛ عکس‌های مناسب را انتخاب کنید، اطلاعات و رنگ‌ها را بررسی کنید و سپس محصول را ذخیره کنید."
          : "اطلاعات پیشنهادی وارد فرم شد. اطلاعات و رنگ‌ها را بررسی کنید و سپس محصول را ذخیره کنید.");
        mentorSuccess("product-ai", formRef.current);
      }
    } catch (error) {
      if (!controller.signal.aborted) setAiError(error instanceof Error && error.name === "TimeoutError"
        ? "زمان پاسخ هوش مصنوعی به پایان رسید. دوباره تلاش کنید."
        : error instanceof Error && !(error instanceof TypeError) && !(error instanceof SyntaxError) ? error.message : "ارتباط با سرور برقرار نشد. دوباره تلاش کنید.");
    } finally {
      aiController.current = null;
      if (!controller.signal.aborted) setAiBusy(null);
    }
  }

  function undoAutofill() {
    if (!beforeAi || imagesUploading) return;
    setState((current) => ({ ...beforeAi.state, images: beforeAi.restoreImages ? beforeAi.state.images : current.images, colors: current.colors }));
    setLaptopSpecs(beforeAi.laptopSpecs);
    setBeforeAi(null);
    setAiImageSearch(null);
    setFailedPageImages([]);
    setImportSource(null);
    setAiError(null);
    setAiWarnings([]);
    setAiNotice("اطلاعات فرم به قبل از تکمیل هوشمند بازگشت.");
  }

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
    if (submitting || generationBusy || imagesUploading || aiBusy) return;
    if (await saveProduct()) {
      router.push("/admin/products");
      router.refresh();
    }
  }

  async function saveProduct() {
    if (savingRef.current || imagesUploading || aiBusy || !formRef.current?.reportValidity()) return;
    if (!state.attributes.length && !laptopSpecs) {
      setError("حداقل یک ویژگی برای محصول اضافه کنید یا مشخصات لپ‌تاپ را فعال کنید.");
      document.getElementById("product-features")?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    savingRef.current = true;
    setSubmitting(true);
    setError(null);

    const payload = {
      description: state.description,
      seoTitle: state.seoTitle,
      seoDescription: state.seoDescription,
      name: state.name,
      slug: state.slug,
      brand: state.brand,
      categoryId: state.categoryId,
      pricingMode: state.pricingMode,
      roundingZeros: state.roundingZeros,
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
        savedIdRef.current ? `/api/admin/products/${savedIdRef.current}` : "/api/admin/products",
        {
          method: savedIdRef.current ? "PATCH" : "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(payload),
        },
      );
      const data = (await response.json().catch(() => ({}))) as { error?: string; product?: { _id: string; updatedAt: string } };

      if (!response.ok) {
        if (response.status === 401) mentorAuthRequired();
        setError(data.error ?? "خطایی هنگام ذخیره محصول رخ داد.");
        return;
      }

      if (!data.product) throw new Error("Missing saved product");
      const wasNew = !savedIdRef.current;
      savedIdRef.current = data.product._id;
      mentorSuccess("product", formRef.current);
      setSavedId(data.product._id);
      // Keep the current route tree while generation runs. A reload of this
      // recovery URL redirects to the saved product rather than creating again.
      if (wasNew) window.history.replaceState(null, "", `/admin/products/new?savedProduct=${data.product._id}`);
      return { id: data.product._id, version: data.product.updatedAt };
    } catch {
      setError("ارتباط با سرور برقرار نشد.");
    } finally {
      savingRef.current = false;
      setSubmitting(false);
    }
  }

  const liveRate =
    state.pricingMode === "dynamic"
      ? (fxStatus?.rates[state.currency] ?? null)
      : null;
  const previewPrice =
    state.pricingMode === "fixed"
      ? state.fixedPrice !== "" && Number.isFinite(parseNumber(state.fixedPrice))
        ? roundProductPrice(parseNumber(state.fixedPrice), state.roundingZeros)
        : null
      : liveRate !== null && Number.isFinite(parseNumber(state.foreignPrice))
        ? calculateDynamicPrice(
            parseNumber(state.foreignPrice), liveRate,
            parseNumber(state.markupPercent) || 0, state.roundingZeros,
          )
        : null;

  const previewFinalPrice = previewPrice === null ? null
    : calculateFinalPrice(previewPrice, parseNumber(state.discountPercent), state.roundingZeros);

  const availableBrands = brands.filter((brand) =>
    (brand.active && brandMatchesCategory(brand, state.categoryId, brandCategories))
    || (initial?.brand === brand.name && initial.categoryId === state.categoryId));
  const completed = [Boolean(state.name && state.categoryId && state.brand), state.images.length > 0,
    state.attributes.some((f) => f.label.trim() && f.value.trim()) || Boolean(state.cpu && state.gpu && state.storage),
    state.pricingMode === "fixed" ? state.fixedPrice !== "" : Boolean(state.foreignPrice)].filter(Boolean).length;
  const inputClass = "w-full rounded-lg border border-input bg-card px-3 py-2.5 text-base";
  return (
    <form data-mentor-form="product" data-mentor-record={initial?._id} ref={formRef} onSubmit={handleSubmit} className="space-y-6 pb-8 text-right">
      <fieldset className="admin-panel space-y-4">
        <legend className="font-bold">معرفی محصول و نمایش در جستجو</legend>
        <p className="text-sm text-muted-foreground">عنوان و توضیح جستجو اختیاری است؛ در صورت خالی بودن، از مشخصات محصول ساخته می‌شود.</p>
        {([['description', 'معرفی محصول', 12000], ['seoTitle', 'عنوان جستجو', 160], ['seoDescription', 'توضیح جستجو', 320]] as const).map(([key, label, max]) => (
          <div key={key} className="space-y-2"><Label htmlFor={key}>{label}</Label><textarea id={key} value={state[key]} maxLength={max} rows={key === 'description' ? 5 : 2} onChange={event => updateField(key, event.target.value)} className="w-full rounded-lg border border-border bg-background p-3 text-sm" /></div>
        ))}
      </fieldset>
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

      <Card data-mentor="product-ai" className="border-primary/25 bg-primary/5">
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><Sparkles className="size-5 text-primary" />تکمیل محصول با هوش مصنوعی</CardTitle>
          <CardDescription>نشانی صفحه محصول را وارد کنید تا مشخصات و تصاویر آن دریافت شود، یا محصول را توضیح دهید.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="space-y-3 rounded-xl border border-primary/20 bg-card p-4">
            <Label htmlFor="ai-product-url">نشانی صفحه محصول</Label>
            <Input id="ai-product-url" type="text" inputMode="url" dir="ltr" value={aiProductUrl} maxLength={4000}
              onChange={(event) => setAiProductUrl(event.target.value)} placeholder="https://example.com/product/laptop"
              disabled={Boolean(aiBusy) || submitting || generationBusy || imagesUploading} aria-describedby="ai-product-url-help" />
            <p id="ai-product-url-help" className="text-xs leading-6 text-muted-foreground">لینک همان مدل و پیکربندی محصول را وارد کنید. مشخصات جایگزین و تصاویر به گالری اضافه می‌شوند. قیمت و موجودی فروشگاه را خودتان تنظیم کنید؛ اطلاعات دریافت‌شده پیش از ذخیره قابل ویرایش است.</p>
            <Button type="button" onClick={() => void generateWithAi("import")}
              disabled={!aiProductUrl.trim() || Boolean(aiBusy) || submitting || generationBusy || imagesUploading}>
              {aiBusy === "import" ? <LoaderCircle className="size-4 animate-spin" /> : <Sparkles className="size-4" />}
              {aiBusy === "import" ? "در حال دریافت محصول..." : "دریافت مشخصات و تصاویر از لینک"}
            </Button>
            {imageProgress && <p role="status" className="text-sm text-primary">{imageProgress}</p>}
            {importSource && <a href={importSource} target="_blank" rel="noopener noreferrer" className="block text-xs text-primary underline">مشاهده صفحه منبع محصول</a>}
            {failedPageImages.length > 0 && <div className="space-y-2">
              <p role="alert" className="text-sm text-destructive">دریافت {failedPageImages.length.toLocaleString("fa-IR")} تصویر ممکن نشد. تصاویر دریافت‌شده و مشخصات در فرم باقی مانده‌اند.</p>
              <Button type="button" variant="outline" onClick={() => void retryPageImages()}
                disabled={Boolean(aiBusy) || submitting || generationBusy || imagesUploading}>تلاش دوباره برای تصاویر ناموفق</Button>
            </div>}
          </div>
          <Label htmlFor="ai-product-description">توضیح محصول برای هوش مصنوعی</Label>
          <textarea id="ai-product-description" value={aiDescription} onChange={(event) => setAiDescription(event.target.value)}
            maxLength={6000} rows={4} disabled={Boolean(aiBusy) || submitting || generationBusy}
            className={`${inputClass} resize-y text-right`} aria-describedby="ai-product-help"
            placeholder="مثلاً لپ‌تاپ ایسوس ویووبوک ۱۵، پردازنده Core i5-1235U، رم ۱۶ گیگ، حافظه ۵۱۲ گیگ SSD، نمایشگر ۱۵.۶ اینچ، قیمت ۴۲ میلیون تومان، موجودی ۳ عدد و گارانتی ۱۸ ماهه سازگار" />
          <p id="ai-product-help" className="text-xs leading-6 text-muted-foreground">قیمت را همراه واحد بنویسید. اطلاعات نامشخص را بعداً تکمیل کنید. اجرای دوباره، فیلدهای پیشنهادی را جایگزین می‌کند. می‌توانید این بخش را خالی بگذارید و فرم را دستی پر کنید.</p>
          <div className="rounded-xl border border-border bg-card p-3">
            <label htmlFor="ai-search-images" className="flex items-center gap-3 text-sm font-bold">
              <input id="ai-search-images" type="checkbox" checked={searchAiImages}
                disabled={Boolean(aiBusy) || submitting || generationBusy || imagesUploading}
                aria-describedby="ai-search-images-help" className="size-4 shrink-0 accent-primary"
                onChange={(event) => {
                  setSearchAiImages(event.target.checked);
                  if (!event.target.checked) {
                    setAiImageSearch(null);
                    if (aiImageSearch) setAiNotice("جستجوی تصاویر غیرفعال شد. اطلاعات فرم و تصاویر اضافه‌شده حفظ شدند.");
                  }
                }} />
              جستجوی تصاویر همراه با تکمیل فرم
            </label>
            <p id="ai-search-images-help" className="ms-7 mt-1 text-xs leading-6 text-muted-foreground">اگر این گزینه خاموش باشد، فقط اطلاعات فرم تکمیل می‌شود.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button type="button" onClick={() => void generateWithAi("autofill")}
              disabled={!aiDescription.trim() || Boolean(aiBusy) || submitting || generationBusy || imagesUploading}>
              {aiBusy === "autofill" ? <LoaderCircle className="size-4 animate-spin" /> : <Sparkles className="size-4" />}
              {aiBusy === "autofill" ? "در حال تکمیل فرم..." : "تکمیل فرم با هوش مصنوعی"}
            </Button>
            {beforeAi && <Button type="button" variant="outline" onClick={undoAutofill} disabled={Boolean(aiBusy) || submitting || generationBusy || imagesUploading}>
              <Undo2 className="size-4" />بازگردانی فرم قبل از تکمیل هوشمند
            </Button>}
          </div>
          {aiImageSearch && <ProductAiImages key={aiImageSearch.id} description={aiImageSearch.description} images={state.images}
            disabled={Boolean(aiBusy) || submitting || generationBusy || imagesUploading}
            onImportingChange={setAiImageImporting}
            onAdd={(url) => setState((current) => ({ ...current, images: [...new Set([...current.images, url])] }))} />}
        </CardContent>
      </Card>
      {aiError && <p role="alert" className="rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">{aiError}</p>}
      {aiNotice && <div role="status" className="rounded-xl border border-primary/20 bg-primary/5 p-4 text-sm leading-7">
        <p>{aiNotice}</p>
        {aiWarnings.length > 0 && <ul className="mt-2 list-inside list-disc">{aiWarnings.map((warning, index) => <li key={index}>{warning}</li>)}</ul>}
      </div>}

      <fieldset disabled={submitting || generationBusy || Boolean(aiBusy) || aiImageImporting} className="grid min-w-0 items-start gap-6 lg:grid-cols-2">
      <Card id="product-basics" className="scroll-mt-6 lg:col-span-2">
        <CardHeader>
          <CardTitle>اطلاعات اصلی محصول</CardTitle>
          <CardDescription>نام، اسلاگ، برند و دسته‌بندی محصول را مشخص کنید.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-5 sm:grid-cols-2">
          <div data-mentor="product-identity" className="grid gap-5 sm:col-span-2 sm:grid-cols-2">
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
            <div className="flex flex-wrap gap-2">
            <Input
              id="slug"
              dir="ltr"
              className="min-w-0 flex-1 basis-40"
              value={state.slug}
              onChange={(event) => updateField("slug", event.target.value)}
              placeholder="asus-rog-strix-g16"
              required
            />
            <Button type="button" variant="outline" onClick={() => void generateWithAi("slug")}
              disabled={!state.name.trim() || Boolean(aiBusy) || submitting || generationBusy || imagesUploading}>
              {aiBusy === "slug" ? <LoaderCircle className="size-4 animate-spin" /> : <Sparkles className="size-4" />}
              {aiBusy === "slug" ? "در حال ساخت..." : "ساخت اسلاگ با هوش مصنوعی"}
            </Button>
            </div>
            <p className="text-xs text-muted-foreground">برای ساخت اسلاگ، ابتدا نام محصول را بنویسید.</p>
          </div>

          </div>
          <div className="space-y-2">
            <Label htmlFor="categoryId">دسته‌بندی</Label>
            <select
              data-mentor="product-category" data-mentor-available={categories.length > 0} id="categoryId"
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
            <p className="text-xs leading-6 text-muted-foreground">دقیق‌ترین دسته را انتخاب کنید؛ مثلاً «پرینتر» به‌جای «لوازم جانبی». محصول در دسته انتخاب‌شده و والدهای آن دیده می‌شود.</p>
          </div>
          <div data-mentor="product-brand" data-mentor-available={availableBrands.length > 0} className="sm:col-span-2"><BrandPicker brands={availableBrands} value={state.brand} onChange={(brand) => updateField("brand", brand)} /></div>
        </CardContent>
      </Card>

      <Card data-mentor="product-pricing" id="product-pricing" className="scroll-mt-6">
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
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="roundingZeros">تعداد صفرهای گرد کردن قیمت</Label>
            <select
              id="roundingZeros"
              className={inputClass}
              value={state.roundingZeros}
              onChange={(event) => updateField("roundingZeros", Number(event.target.value))}
              aria-describedby="rounding-help"
            >
              <option value={0}>بدون گرد کردن</option>
              {[1, 2, 3, 4, 5].map((zeros) => (
                <option key={zeros} value={zeros}>
                  {zeros.toLocaleString("fa-IR")} صفر — نزدیک‌ترین {(10 ** zeros).toLocaleString("fa-IR")} تومان
                </option>
              ))}
            </select>
            <p id="rounding-help" className="text-xs text-muted-foreground">
              قیمت پایه و قیمت نهایی پس از تخفیف گرد می‌شوند. مثلاً با ۲ صفر، ۹۸٬۷۴۳٬۵۳۳ به ۹۸٬۷۴۳٬۵۰۰ تومان تبدیل می‌شود. مقدار نیمه به بالا گرد می‌شود.
            </p>
          </div>

          <div className="rounded-xl border border-primary/15 bg-primary/5 p-4" aria-live="polite">
            <div className="text-sm font-bold text-foreground">پیش‌نمایش قیمت پایه</div>
            {previewPrice !== null ? (
              <div className="mt-2 text-lg font-black text-primary">
                {formatToman(previewPrice)}
              </div>
            ) : (
              <div className="mt-2 text-sm text-muted-foreground">
                {state.pricingMode === "fixed" ? "قیمت محصول را وارد کنید." : fxError ?? "در حال دریافت نرخ زنده..."}
              </div>
            )}
            {liveRate !== null ? (
              <div className="mt-1 text-xs text-muted-foreground" dir="ltr">
                1 {state.currency} = {liveRate.toLocaleString("en-US")}
              </div>
            ) : null}
            {previewFinalPrice !== null && parseNumber(state.discountPercent) > 0 ? (
              <div className="mt-3 border-t border-primary/15 pt-3">
                <div className="text-sm font-bold">قیمت نهایی پس از تخفیف و گرد کردن</div>
                <div className="mt-2 text-lg font-black text-primary">{formatToman(previewFinalPrice)}</div>
              </div>
            ) : null}
          </div>
        </CardContent>
      </Card>

      <Card data-mentor="product-stock">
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

      <Card data-mentor="product-features" data-mentor-valid={laptopSpecs || state.attributes.length > 0} id="product-features" className="scroll-mt-6 lg:col-span-2">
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

      <Card data-mentor="product-images" data-mentor-valid={state.images.length > 0 && !imagesUploading} id="product-images" className="scroll-mt-6 lg:col-span-2">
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
            disabled={submitting || generationBusy || Boolean(aiBusy) || aiImageImporting}
            onUploadingChange={setImagesUploading}
          />
        </CardContent>
      </Card>

      <Card data-mentor="product-colors" id="product-colors" className="scroll-mt-6 lg:col-span-2">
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
      <ProductBlogGenerator productId={savedId} disabled={submitting || imagesUploading || Boolean(aiBusy)}
        onSave={saveProduct} onBusyChange={setGenerationBusy} />
      <div data-mentor="product-save" className="sticky bottom-3 z-20 flex flex-wrap items-center justify-end gap-3 rounded-2xl border border-border bg-card/95 p-4 shadow-xl backdrop-blur">
        <div className="me-auto hidden sm:block"><p className="text-sm font-bold">{state.name || "محصول جدید"}</p><p className="mt-1 text-xs text-muted-foreground">{previewFinalPrice !== null ? formatToman(previewFinalPrice) : "اطلاعات را تکمیل و ذخیره کنید"}</p></div>
        <Button
          type="button"
          variant="outline"
          onClick={() => router.push("/admin/products")}
          disabled={submitting || generationBusy || Boolean(aiBusy) || imagesUploading}
        >
          انصراف
        </Button>
        <Button type="submit" disabled={submitting || imagesUploading || generationBusy || Boolean(aiBusy)}>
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
