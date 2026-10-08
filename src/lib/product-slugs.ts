import "server-only";
import { ProductModel } from "@/models/Product";
import { AppError } from "@/lib/errors";

/** Legacy rows may not have an alias array yet; check both ownership fields. */
export async function assertProductSlugAvailable(slug: string, productId?: string) {
  const owner = await ProductModel.exists({
    $or: [{ slug }, { slugs: slug }], ...(productId ? { _id: { $ne: productId } } : {}),
  });
  if (owner) throw new AppError("این نامک یا نشانی قبلی آن متعلق به محصول دیگری است.", 409);
}
