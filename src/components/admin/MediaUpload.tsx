/* eslint-disable @next/next/no-img-element -- Admin-managed storage URLs and upload previews use native images. */
"use client";
import { useUploadStatus } from "@/components/admin/ActionForm";
import { useRef, useState } from "react";
import { ImagePlus, LoaderCircle, X } from "lucide-react";
import { PRODUCT_IMAGE_ACCEPT, validateProductImageFile } from "@/lib/image-upload-policy";

import {
  formatImageUploadFeedback,
  type ImageUploadFeedback,
} from "@/lib/image-upload-feedback";

export default function MediaUpload({
  name = "image",
  initialValue = "",
  value,
  onChange,
  hint = "حداکثر ۱۰ مگابایت · تصویر مربع برای دسته‌بندی",
}: {
  name?: string;
  initialValue?: string;
  value?: string;
  onChange?: (url: string) => void;
  hint?: string;
}) {
  const uploadStatus = useUploadStatus();
  const [local, setLocal] = useState(initialValue);
  const [busy, setBusy] = useState(false);
  const uploadingRef = useRef(false);
  const [error, setError] = useState("");
  const [optimization, setOptimization] = useState<ImageUploadFeedback | null>(
    null,
  );
  const url = value ?? local;
  function change(next: string) {
    setOptimization(null);
    setLocal(next);
    onChange?.(next);
  }
  async function upload(file?: File) {
    if (!file || uploadingRef.current) return;
    setOptimization(null);
    try {
      validateProductImageFile(file);
    } catch (error) {
      setError(error instanceof Error ? error.message : "تصویر معتبر انتخاب کنید.");
      return;
    }
    uploadingRef.current = true;
    setBusy(true);
    uploadStatus(true);
    setError("");
    try {
      const data = new FormData();
      data.set("file", file);
      const response = await fetch("/api/admin/media", {
        method: "POST",
        body: data,
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok || typeof body.image?.url !== "string" || !body.image.url)
        throw new Error(body.error || "بارگذاری تصویر ناموفق بود.");
      change(body.image.url);
      setOptimization(body.image.optimization ?? null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "ارتباط برقرار نشد.");
    } finally {
      uploadingRef.current = false;
      setBusy(false);
      uploadStatus(false);
    }
  }
  return (
    <div className="space-y-3">
      <input type="hidden" name={name} value={url} />
      <div className="flex items-center gap-4 rounded-xl border border-dashed border-border bg-background p-3">
        <div className="flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-muted">
          {url ? (
            <img
              src={url}
              alt="پیش‌نمایش تصویر"
              className="h-full w-full object-contain"
            />
          ) : (
            <ImagePlus className="size-7 text-muted-foreground" />
          )}
        </div>
        <div className="min-w-0 flex-1">
          <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-bold text-primary">
            {busy ? (
              <LoaderCircle className="size-4 animate-spin" />
            ) : (
              <ImagePlus className="size-4" />
            )}
            {busy ? "در حال بارگذاری…" : "انتخاب و بارگذاری تصویر"}
            <input
              aria-label="انتخاب تصویر"
              type="file"
              accept={PRODUCT_IMAGE_ACCEPT}
              disabled={busy}
              className="sr-only"
              onChange={(e) => {
                void upload(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
          </label>
          <p className="mt-2 text-[10px] leading-5 text-muted-foreground">
            {hint}
          </p>
          {url && (
            <button
              type="button"
              disabled={busy}
              onClick={() => change("")}
              className="mt-1 inline-flex items-center gap-1 text-xs text-destructive"
            >
              <X className="size-3" />
              حذف تصویر
            </button>
          )}
        </div>
      </div>
      <label className="block space-y-1 text-xs text-muted-foreground">
        <span>یا نشانی تصویر</span>
        <input
          dir="ltr"
          disabled={busy}
          value={url}
          onChange={(e) => change(e.target.value)}
          placeholder="https://…"
        />
      </label>
      {error && (
        <p role="alert" className="text-xs text-destructive">
          {error}
        </p>
      )}
      {busy && (
        <p role="status" className="text-xs text-muted-foreground">
          پس از پایان بارگذاری، تغییرات فرم را ذخیره کنید.
        </p>
      )}
      {optimization && !busy && (
        <p
          role="status"
          className="text-xs text-emerald-700 dark:text-emerald-400"
        >
          {formatImageUploadFeedback(optimization)}
        </p>
      )}
    </div>
  );
}
