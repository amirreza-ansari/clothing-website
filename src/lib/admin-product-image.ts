import "server-only";

import { ProductImageError } from "@/lib/storage-helper";

export function readProductImageFile(formData: FormData): File {
  const file = formData.get("file");

  if (
    !file ||
    typeof file === "string" ||
    typeof (file as File).arrayBuffer !== "function"
  ) {
    throw new ProductImageError("فایل تصویر انتخاب نشده است.");
  }

  return file as File;
}

export function readPreviousImageReference(formData: FormData): string | null {
  const reference = formData.get("previousKey") ?? formData.get("previousUrl");
  if (typeof reference !== "string") return null;
  return reference.trim() || null;
}
