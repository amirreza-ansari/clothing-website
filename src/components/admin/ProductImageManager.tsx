"use client";

/* eslint-disable @next/next/no-img-element */

import { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ImagePlus,
  Link,
  Loader2,
  RefreshCw,
  Star,
  Trash2,
  Upload,
} from "lucide-react";
import { formatImageUploadFeedback, type ImageUploadFeedback } from "@/lib/image-upload-feedback";
import { PRODUCT_IMAGE_ACCEPT, validateProductImageFile } from "@/lib/image-upload-policy";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type ProductImageManagerProps = {
  images: string[];
  onChange: (images: string[]) => void;
  disabled?: boolean;
  onUploadingChange?: (uploading: boolean) => void;
};

type StatusMessage = {
  type: "success" | "error";
  text: string;
};

export function ProductImageManager({
  images,
  onChange,
  disabled = false,
  onUploadingChange,
}: ProductImageManagerProps) {
  const [dragging, setDragging] = useState(false);
  const [manualUrl, setManualUrl] = useState("");
  const [uploadingCount, setUploadingCount] = useState(0);
  const [uploadLabel, setUploadLabel] = useState("");
  const [deletingIndex, setDeletingIndex] = useState<number | null>(null);
  const [replacingIndex, setReplacingIndex] = useState<number | null>(null);
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const [status, setStatus] = useState<StatusMessage | null>(null);
  const uploadInputRef = useRef<HTMLInputElement | null>(null);
  const replaceInputRef = useRef<HTMLInputElement | null>(null);
  const replaceTargetRef = useRef<number | null>(null);
  const imagesRef = useRef(images);
  const operationRef = useRef(false);
  const operationPending = uploadingCount > 0 || replacingIndex !== null || deletingIndex !== null;
  const busy = disabled || operationPending;

  useEffect(() => {
    imagesRef.current = images;
  }, [images]);

  useEffect(() => {
    onUploadingChange?.(operationPending);
  }, [onUploadingChange, operationPending]);

  useEffect(() => {
    if (!status || status.type === "error") return;
    const timeout = window.setTimeout(() => setStatus(null), 4500);
    return () => window.clearTimeout(timeout);
  }, [status]);

  const commitImages = useCallback(
    (nextImages: string[]) => {
      imagesRef.current = nextImages;
      onChange(nextImages);
    },
    [onChange],
  );

  const showStatus = useCallback((message: StatusMessage) => {
    setStatus(message);
  }, []);

  async function uploadFiles(files: FileList | File[]) {
    if (files.length === 0 || disabled || operationRef.current) return;

    operationRef.current = true;
    setStatus(null);
    const selectedFiles = Array.from(files);
    const failures: string[] = [];
    let successMessage = "";
    let uploaded = 0;
    setUploadingCount(selectedFiles.length);

    for (const file of selectedFiles) {
      setUploadLabel(file.name);

      try {
        validateProductImageFile(file);
        const formData = new FormData();
        formData.append("file", file);

        const response = await fetch("/api/admin/product-images/upload", {
          method: "POST",
          body: formData,
        });
        const data = (await response.json().catch(() => ({}))) as {
          error?: string;
          image?: {
            key: string;
            url: string;
            optimization?: ImageUploadFeedback;
          };
        };

        if (!response.ok || !data.image?.url) {
          throw new Error(data.error ?? "آپلود تصویر ناموفق بود.");
        }

        commitImages([...imagesRef.current, data.image.url]);
        uploaded++;
        successMessage = data.image.optimization
            ? `${file.name} آپلود شد؛ ${formatImageUploadFeedback(data.image.optimization)}`
            : `${file.name} با موفقیت آپلود شد.`;
      } catch (error) {
        failures.push(`${file.name}: ${error instanceof Error ? error.message : "آپلود تصویر ناموفق بود."}`);
      }
    }

    showStatus(failures.length ? {
      type: "error",
      text: `${uploaded.toLocaleString("fa-IR")} تصویر بارگذاری شد. ${failures.join(" · ")}`,
    } : {
      type: "success",
      text: selectedFiles.length === 1 ? successMessage : `${uploaded.toLocaleString("fa-IR")} تصویر با موفقیت بارگذاری شد.`,
    });
    operationRef.current = false;
    setUploadingCount(0);
    setUploadLabel("");
    if (uploadInputRef.current) uploadInputRef.current.value = "";
  }

  function addManualUrl() {
    if (disabled || operationRef.current) return;
    const url = manualUrl.trim();
    if (!url) return;

    setStatus(null);

    if (imagesRef.current.includes(url)) {
      setStatus({ type: "error", text: "این آدرس از قبل در لیست تصاویر وجود دارد." });
      return;
    }

    commitImages([...imagesRef.current, url]);
    setManualUrl("");
    showStatus({ type: "success", text: "آدرس تصویر به لیست اضافه شد." });
  }

  function moveImage(index: number, direction: -1 | 1) {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= imagesRef.current.length) return;

    const nextImages = [...imagesRef.current];
    [nextImages[index], nextImages[targetIndex]] = [
      nextImages[targetIndex],
      nextImages[index],
    ];
    commitImages(nextImages);
  }

  function reorderImages(fromIndex: number, toIndex: number) {
    if (disabled || operationRef.current) return;
    if (
      fromIndex === toIndex ||
      fromIndex < 0 ||
      toIndex < 0 ||
      fromIndex >= imagesRef.current.length ||
      toIndex >= imagesRef.current.length
    ) {
      return;
    }

    const nextImages = [...imagesRef.current];
    const [movedImage] = nextImages.splice(fromIndex, 1);
    nextImages.splice(toIndex, 0, movedImage);
    commitImages(nextImages);
  }

  function setMainImage(index: number) {
    if (index === 0) return;

    const nextImages = [
      imagesRef.current[index],
      ...imagesRef.current.filter((_, imageIndex) => imageIndex !== index),
    ];
    commitImages(nextImages);
    showStatus({ type: "success", text: "تصویر اصلی محصول تغییر کرد." });
  }

  async function deleteImage(index: number) {
    if (disabled || operationRef.current) return;
    const image = imagesRef.current[index];
    if (!image || !window.confirm("این تصویر حذف شود؟")) return;

    operationRef.current = true;
    setDeletingIndex(index);
    setStatus(null);

    try {
      const response = await fetch("/api/admin/product-images/delete", {
        method: "DELETE",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ key: image }),
      });
      const data = (await response.json().catch(() => ({}))) as { error?: string };

      if (!response.ok) {
        throw new Error(data.error ?? "حذف تصویر ناموفق بود.");
      }

      commitImages(imagesRef.current.filter((_, imageIndex) => imageIndex !== index));
      showStatus({ type: "success", text: "تصویر از محصول حذف شد." });
    } catch (error) {
      showStatus({
        type: "error",
        text: error instanceof Error ? error.message : "حذف تصویر ناموفق بود.",
      });
    } finally {
      operationRef.current = false;
      setDeletingIndex(null);
    }
  }

  function openReplacePicker(index: number) {
    if (disabled || operationRef.current) return;
    replaceTargetRef.current = index;
    replaceInputRef.current?.click();
  }

  async function replaceImage(file: File | undefined) {
    const index = replaceTargetRef.current;
    replaceTargetRef.current = null;

    if (!file || index == null || disabled || operationRef.current) return;

    operationRef.current = true;
    setReplacingIndex(index);
    setStatus(null);

    try {
      validateProductImageFile(file);
      const previousImage = imagesRef.current[index] ?? "";
      const formData = new FormData();
      formData.append("file", file);
      formData.append("previousKey", previousImage);

      const response = await fetch("/api/admin/product-images/replace", {
        method: "POST",
        body: formData,
      });
      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
        image?: {
          key: string;
          url: string;
          optimization?: ImageUploadFeedback;
        };
      };

      if (!response.ok || !data.image?.url) {
        throw new Error(data.error ?? "به‌روزرسانی تصویر ناموفق بود.");
      }

      const nextImages = [...imagesRef.current];
      nextImages[index] = data.image.url;
      commitImages(nextImages);
      showStatus({
        type: "success",
        text: data.image.optimization
          ? `تصویر جایگزین شد؛ ${formatImageUploadFeedback(data.image.optimization)}`
          : "تصویر با موفقیت جایگزین شد.",
      });
    } catch (error) {
      showStatus({
        type: "error",
        text: error instanceof Error ? error.message : "به‌روزرسانی تصویر ناموفق بود.",
      });
    } finally {
      operationRef.current = false;
      setReplacingIndex(null);
      if (replaceInputRef.current) replaceInputRef.current.value = "";
    }
  }

  return (
    <div className="space-y-5">
      <input
        ref={uploadInputRef}
        type="file"
        accept={PRODUCT_IMAGE_ACCEPT}
        multiple
        className="hidden"
        disabled={busy}
        onChange={(event) => uploadFiles(event.target.files ?? [])}
      />
      <input
        ref={replaceInputRef}
        type="file"
        accept={PRODUCT_IMAGE_ACCEPT}
        className="hidden"
        disabled={busy}
        onChange={(event) => replaceImage(event.target.files?.[0])}
      />

      <button
        type="button"
        onClick={() => uploadInputRef.current?.click()}
        onDragOver={(event) => {
          event.preventDefault();
          if (!busy) setDragging(true);
        }}
        onDragLeave={(event) => {
          event.preventDefault();
          setDragging(false);
        }}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          if (!busy) uploadFiles(event.dataTransfer.files);
        }}
        disabled={busy}
        className={cn(
          "flex w-full flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed px-6 py-10 text-center transition-colors",
          dragging
            ? "border-primary bg-primary/10"
            : "border-border bg-muted/30 hover:border-primary/60 hover:bg-primary/5",
          busy ? "cursor-not-allowed opacity-60" : "cursor-pointer",
        )}
      >
        {uploadingCount > 0 ? (
          <Loader2 className="size-8 animate-spin text-primary" />
        ) : (
          <Upload className="size-8 text-primary" />
        )}
        <span className="text-sm font-black text-foreground">
          {uploadingCount > 0 ? `در حال آپلود ${uploadLabel || "تصویر"}...` : "تصاویر را اینجا رها کنید"}
        </span>
        <span className="text-xs text-muted-foreground">
          یا کلیک کنید · JPG، PNG، WebP، AVIF یا GIF · حداکثر ۱۰ مگابایت
        </span>
      </button>

      {status ? (
        <div
          role={status.type === "error" ? "alert" : "status"}
          className={cn(
            "flex items-center gap-2 rounded-xl border px-4 py-3 text-sm font-medium",
            status.type === "success"
              ? "border-primary/25 bg-primary/10 text-primary"
              : "border-destructive/30 bg-destructive/10 text-destructive",
          )}
        >
          {status.type === "success" ? (
            <CheckCircle2 className="size-4 shrink-0" />
          ) : (
            <AlertTriangle className="size-4 shrink-0" />
          )}
          <span>{status.text}</span>
        </div>
      ) : null}

      <div className="flex flex-col gap-2 sm:flex-row">
        <Input
          dir="ltr"
          type="url"
          placeholder="https://example.com/product.jpg"
          value={manualUrl}
          disabled={busy}
          onChange={(event) => setManualUrl(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              addManualUrl();
            }
          }}
        />
        <Button
          type="button"
          variant="outline"
          onClick={addManualUrl}
          disabled={busy || !manualUrl.trim()}
        >
          <Link className="size-4" />
          افزودن آدرس تصویر
        </Button>
      </div>

      {images.length > 0 ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {images.map((image, index) => {
            const isMain = index === 0;
            const isBusy = deletingIndex === index || replacingIndex === index;
            const actionDisabled = busy;
            const isDragged = draggedIndex === index;

            return (
              <figure
                key={`${image}-${index}`}
                draggable={!actionDisabled}
                onDragStart={(event) => {
                  setDraggedIndex(index);
                  event.dataTransfer.effectAllowed = "move";
                }}
                onDragOver={(event) => {
                  event.preventDefault();
                  event.dataTransfer.dropEffect = "move";
                }}
                onDrop={(event) => {
                  event.preventDefault();
                  if (draggedIndex !== null) reorderImages(draggedIndex, index);
                  setDraggedIndex(null);
                }}
                onDragEnd={() => setDraggedIndex(null)}
                className={cn(
                  "group overflow-hidden rounded-2xl border border-border bg-card shadow-card transition-opacity",
                  isDragged ? "opacity-60" : "opacity-100",
                )}
              >
                <div className="relative aspect-[4/3] bg-muted">
                  <img
                    src={image}
                    alt={`تصویر محصول ${index + 1}`}
                    className="h-full w-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent opacity-0 transition-opacity group-hover:opacity-100" />

                  {isMain ? (
                    <span className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-full bg-primary px-2.5 py-1 text-[11px] font-black text-primary-foreground shadow">
                      <Star className="size-3 fill-current" />
                      تصویر اصلی
                    </span>
                  ) : null}

                  {isBusy ? (
                    <div className="absolute inset-0 z-10 flex items-center justify-center bg-black/50">
                      <Loader2 className="size-7 animate-spin text-white" />
                    </div>
                  ) : null}

                  <div className="absolute inset-x-0 bottom-0 z-10 flex items-center justify-center gap-2 p-3 opacity-0 transition-opacity group-hover:opacity-100">
                    {!isMain ? (
                        <IconAction
                          title="انتخاب به عنوان تصویر اصلی"
                          onClick={() => setMainImage(index)}
                          disabled={actionDisabled}
                        >
                          <Star />
                        </IconAction>
                    ) : null}
                    <IconAction
                      title="انتقال به چپ"
                      onClick={() => moveImage(index, -1)}
                      disabled={actionDisabled || index === 0}
                    >
                      <ChevronLeft />
                    </IconAction>
                    <IconAction
                      title="انتقال به راست"
                      onClick={() => moveImage(index, 1)}
                      disabled={actionDisabled || index === images.length - 1}
                    >
                      <ChevronRight />
                    </IconAction>
                    <IconAction
                      title="جایگزینی تصویر"
                      onClick={() => openReplacePicker(index)}
                      disabled={actionDisabled}
                    >
                      <RefreshCw />
                    </IconAction>
                    <IconAction
                      title="حذف تصویر"
                      onClick={() => deleteImage(index)}
                      disabled={actionDisabled}
                      destructive
                    >
                      <Trash2 />
                    </IconAction>
                  </div>
                </div>

                <figcaption className="flex items-center justify-between gap-2 px-3 py-2.5 text-xs text-muted-foreground">
                  <span className="truncate" dir="ltr">
                    {image}
                  </span>
                  {isMain ? (
                    <span className="shrink-0 font-black text-primary">اصلی</span>
                  ) : (
                    <span className="shrink-0">{index + 1}</span>
                  )}
                </figcaption>
              </figure>
            );
          })}

          <button
            type="button"
            onClick={() => uploadInputRef.current?.click()}
            disabled={busy}
            className="flex min-h-44 flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-border bg-muted/30 text-muted-foreground transition-colors hover:border-primary/60 hover:bg-primary/5 hover:text-primary disabled:cursor-not-allowed disabled:opacity-60"
          >
            <ImagePlus className="size-7" />
            <span className="text-sm font-black">افزودن تصویر</span>
          </button>
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-border bg-card px-6 py-8 text-center text-sm text-muted-foreground">
          هنوز تصویری برای این محصول ثبت نشده است.
        </div>
      )}
    </div>
  );
}

function IconAction({
  title,
  onClick,
  disabled,
  destructive = false,
  children,
}: {
  title: string;
  onClick: () => void;
  disabled?: boolean;
  destructive?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "inline-flex size-9 items-center justify-center rounded-full border border-white/20 bg-black/55 text-white backdrop-blur transition-colors hover:bg-primary hover:text-primary-foreground disabled:cursor-not-allowed disabled:opacity-50 [&_svg]:size-4",
        destructive && "hover:bg-destructive hover:text-white",
      )}
    >
      {children}
    </button>
  );
}
