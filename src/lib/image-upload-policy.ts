export const MAX_PRODUCT_IMAGE_BYTES = 10 * 1024 * 1024;
export const ALLOWED_PRODUCT_IMAGE_TYPES = [
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/avif",
  "image/gif",
] as const;

export const PRODUCT_IMAGE_ACCEPT = [
  ...ALLOWED_PRODUCT_IMAGE_TYPES,
  ".jpg", ".jpeg", ".jfif", ".png", ".webp", ".avif", ".gif",
].join(",");

export class ProductImageError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ProductImageError";
  }
}

/** Cheap checks shared by the pickers and server; format is validated from bytes. */
export function validateProductImageFile(file: File): void {
  if (!file || typeof file.arrayBuffer !== "function") {
    throw new ProductImageError("فایل تصویر انتخاب نشده است.");
  }
  if (file.size === 0) throw new ProductImageError("فایل تصویر خالی است.");
  if (file.size > MAX_PRODUCT_IMAGE_BYTES) {
    throw new ProductImageError("حجم تصویر نباید بیشتر از ۱۰ مگابایت باشد.");
  }
  // File.type and the extension are browser hints, not proof of image format.
  // optimizeImageFile must recognize and decode the contents before storage.
}
