"use server";
import { parseFilterSettings } from "@/lib/catalog/filter-config";
import { Types } from "mongoose";
import { revalidatePath } from "next/cache";
import { isAdminRequest } from "@/lib/admin-auth";
import { connectDB } from "@/lib/db";
import { BrandModel } from "@/models/Brand";
import { CategoryModel } from "@/models/Category";
import { ProductModel } from "@/models/Product";
import { OrderModel } from "@/models/Order";
import { UserModel } from "@/models/User";
import { moderateProductReview } from "@/lib/reviews";
import { AppError } from "@/lib/errors";
import { enqueueOrderSms, retrySmsNotification } from "@/lib/sms";
import { SmsNotificationModel } from "@/models/SmsNotification";
import {
  AdminInputError,
  textField,
  slugField,
  numberField,
  safeLink,
  validateCategoryTree,
  canAdvanceOrder,
} from "@/lib/admin-validation";
import type { ActionResult } from "@/components/admin/ActionForm";
async function authorize() {
  if (!(await isAdminRequest()))
    throw new AdminInputError("برای ادامه وارد حساب مدیریت شوید.");
  await connectDB();
}
function idField(data: FormData) {
  const id = String(data.get("id") ?? "");
  if (!Types.ObjectId.isValid(id))
    throw new AdminInputError("شناسه معتبر نیست.");
  return id;
}
function failure(error: unknown): ActionResult {
  if (error instanceof AdminInputError || error instanceof AppError) return { error: error.message };
  if (
    error &&
    typeof error === "object" &&
    "code" in error &&
    error.code === 11000
  )
    return { error: "این نامک یا شماره موبایل قبلاً ثبت شده است." };
  console.error(
    "Admin operation failed",
    error instanceof Error ? error.name : "UnknownError",
  );
  return { error: "ذخیره تغییرات ممکن نشد. دوباره تلاش کنید." };
}
export async function saveCategory(
  _: ActionResult,
  data: FormData,
): Promise<ActionResult> {
  try {
    await authorize();
    const id = data.get("id") ? idField(data) : new Types.ObjectId().toString();
    const parentId =
      textField(data.get("parentId") ?? "", "والد", 24, false) || null;
    const categories = await CategoryModel.find().select("parentId").lean();
    validateCategoryTree(
      categories.map((c) => ({
        id: String(c._id),
        parentId: c.parentId ? String(c.parentId) : null,
      })),
      id,
      parentId,
    );
    let filterSettings;
    if (data.has("filterSettings")) {
      try { filterSettings = parseFilterSettings(JSON.parse(String(data.get("filterSettings")))); }
      catch (error) { throw new AdminInputError(error instanceof SyntaxError ? "تنظیمات فیلتر معتبر نیست." : (error as Error).message); }
    }
    const input = {
      ...(filterSettings ? { filterSettings } : {}),
      name: textField(data.get("name"), "نام دسته‌بندی", 100),
      description: textField(data.get("description") ?? "", "معرفی دسته‌بندی", 12000, false),
      seoTitle: textField(data.get("seoTitle") ?? "", "عنوان جستجو", 160, false),
      seoDescription: textField(data.get("seoDescription") ?? "", "توضیح جستجو", 320, false),
      slug: slugField(data.get("slug")),
      parentId,
      image: safeLink(data.get("image") ?? "", true),
      icon: textField(data.get("icon") ?? "Laptop", "نماد", 40, false),
      order: numberField(data.get("order"), "ترتیب", 0, 9999),
      showOnHome: data.get("showOnHome") === "on",
    };
    if (data.get("id")) {
      if (
        !(await CategoryModel.findByIdAndUpdate(
          id,
          { $set: input },
          { runValidators: true },
        ))
      )
        throw new AdminInputError("دسته‌بندی یافت نشد.");
    } else await CategoryModel.create({ _id: id, ...input });
    revalidatePath("/", "layout");
    return { success: "دسته‌بندی ذخیره شد و در فروشگاه قابل مشاهده است." };
  } catch (e) {
    return failure(e);
  }
}
export async function deleteCategory(
  _: ActionResult,
  data: FormData,
): Promise<ActionResult> {
  try {
    await authorize();
    const id = idField(data);
    if (
      (await CategoryModel.exists({ parentId: id })) ||
      (await ProductModel.exists({ categoryId: id }))
    )
      throw new AdminInputError(
        "ابتدا محصولات و زیرمجموعه‌ها را به دسته‌بندی دیگری منتقل کنید.",
      );
    if (await BrandModel.exists({ categoryIds: id })) throw new AdminInputError("ابتدا این دسته‌بندی را از برندهای مرتبط حذف کنید.");
    await CategoryModel.findByIdAndDelete(id);
    revalidatePath("/", "layout");
    return { success: "دسته‌بندی حذف شد." };
  } catch (e) {
    return failure(e);
  }
}
export async function saveCustomer(
  _: ActionResult,
  data: FormData,
): Promise<ActionResult> {
  try {
    await authorize();
    const id = idField(data);
    const mobileNumber = textField(
      data.get("mobileNumber"),
      "شماره موبایل",
      11,
    );
    if (!/^09\d{9}$/.test(mobileNumber))
      throw new AdminInputError(
        "شماره موبایل باید با ۰۹ شروع شود و ۱۱ رقم انگلیسی باشد.",
      );
    const email = textField(data.get("email") ?? "", "ایمیل", 200, false);
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
      throw new AdminInputError("ایمیل معتبر نیست.");
    const user = await UserModel.findByIdAndUpdate(
      id,
      {
        $set: {
          name: textField(data.get("name"), "نام", 100),
          mobileNumber,
          email: email || null,
          isBlocked: data.get("isBlocked") === "on",
        },
      },
      { runValidators: true },
    );
    if (!user) throw new AdminInputError("کاربر یافت نشد.");
    revalidatePath("/admin/users");
    return { success: "اطلاعات مشتری ذخیره شد." };
  } catch (e) {
    return failure(e);
  }
}
export async function updateOrder(
  _: ActionResult,
  data: FormData,
): Promise<ActionResult> {
  try {
    await authorize();
    const id = idField(data);
    const order = await OrderModel.findById(id).lean();
    const status = String(data.get("status"));
    if (
      !order ||
      !canAdvanceOrder(order.status, status, order.paymentStatus === "paid")
    )
      throw new AdminInputError(
        "فقط سفارش پرداخت‌شده را می‌توان به مرحله بعدی ارسال یا تحویل منتقل کرد.",
      );
    if (
      order.paymentReviewRequired ||
      (order.lifecycleVersion === 2 &&
        order.reservationStatus !== "consumed")
    ) {
      throw new AdminInputError(
        "پیش از تغییر ارسال، بررسی پرداخت و رزرو موجودی را تکمیل کنید.",
      );
    }
    const trackingCode = textField(
      data.get("trackingCode") ?? "",
      "کد رهگیری",
      100,
      false,
    );
    if (["shipped", "delivered"].includes(status) && !trackingCode)
      throw new AdminInputError("برای ارسال سفارش، کد رهگیری را وارد کنید.");
    const db = await connectDB();
    await db.connection.transaction(async (session) => {
      const current = await OrderModel.findOne({ _id: id, status: order.status, paymentStatus: "paid", updatedAt: order.updatedAt }).session(session);
      if (!current) throw new AdminInputError("سفارش تغییر کرده است. صفحه را تازه کنید.");
      current.status = status as typeof current.status;
      current.trackingCode = trackingCode || null;
      current.fulfillmentStatus = ["shipped", "delivered"].includes(status) ? "complete" : "pending";
      current.fulfillmentNote = null;
      current.shippingPaymentStatus = current.shippingMethod === "tipax" ? "POST_PAID_ON_DELIVERY" : null;
      current.fulfillmentAudit.push({ at: new Date(), action: "admin_update", note: `status=${status}; tracking=${trackingCode}` });
      await current.save({ session });
      if (status === "shipped" || status === "delivered") await enqueueOrderSms(current, status, session);
    });
    revalidatePath("/admin/orders");
    revalidatePath("/admin/overview");
    return { success: "وضعیت سفارش ذخیره شد." };
  } catch (e) {
    return failure(e);
  }
}

export async function deleteOrder(
  _: ActionResult,
  data: FormData,
): Promise<ActionResult> {
  try {
    await authorize();
    const id = idField(data);
    const deleted = await OrderModel.findByIdAndDelete(id);
    if (!deleted) throw new AdminInputError("سفارش پیدا نشد یا قبلاً حذف شده است.");
    await SmsNotificationModel.deleteMany({ orderId: id });
    revalidatePath("/admin/orders");
    revalidatePath("/admin/overview");
    revalidatePath("/account");
    revalidatePath("/account/orders");
    return { success: "سفارش حذف شد." };
  } catch (e) {
    return failure(e);
  }
}

export async function retryOrderSms(_: ActionResult, data: FormData): Promise<ActionResult> {
  try {
    await authorize();
    const notificationId = idField(data);
    const result = await retrySmsNotification(notificationId);
    if (!result.matchedCount) throw new AdminInputError("پیامک قابل تلاش مجدد پیدا نشد.");
    revalidatePath("/admin/orders");
    return { success: "ارسال پیامک برای تلاش مجدد در صف قرار گرفت." };
  } catch (e) {
    return failure(e);
  }
}
export async function moderateReview(
  _: ActionResult,
  data: FormData,
): Promise<ActionResult> {
  try {
    await authorize();
    const id = idField(data);
    await moderateProductReview(id, String(data.get("operation")));
    revalidatePath("/", "layout");
    return { success: "دیدگاه به‌روزرسانی شد." };
  } catch (e) {
    return failure(e);
  }
}
