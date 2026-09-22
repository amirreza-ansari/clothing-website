"use server";
import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { isAdminRequest } from "@/lib/admin-auth";
import { connectDB } from "@/lib/db";
import { AdminInputError, textField } from "@/lib/admin-validation";
import { nextNoteReview, validateAdminNote } from "@/lib/admin-notes";
import { AdminNoteModel } from "@/models/AdminNote";
import type { ActionResult } from "@/components/admin/ActionForm";

async function authorize() {
  if (!(await isAdminRequest())) throw new AdminInputError("برای ادامه وارد حساب مدیریت شوید.");
  await connectDB();
}
function failure(error: unknown): ActionResult {
  return { error: error instanceof AdminInputError ? error.message : "ذخیره یادداشت ممکن نشد. دوباره تلاش کنید." };
}
function noteId(data: FormData) {
  return textField(data.get("id"), "شناسه یادداشت", 80);
}

export async function saveAdminNote(_: ActionResult, data: FormData): Promise<ActionResult> {
  try {
    await authorize();
    const input = validateAdminNote(data);
    if (data.get("id")) {
      const result = await AdminNoteModel.updateOne({ _id: noteId(data), deleted: false }, { $set: input }, { runValidators: true });
      if (!result.matchedCount) throw new AdminInputError("یادداشت یافت نشد؛ صفحه را تازه کنید.");
    } else {
      await AdminNoteModel.create({ _id: randomUUID(), ...input });
    }
    revalidatePath("/admin/notes");
    return { success: "یادداشت ذخیره شد." };
  } catch (error) { return failure(error); }
}

export async function checkAdminNote(_: ActionResult, data: FormData): Promise<ActionResult> {
  try {
    await authorize();
    const now = new Date();
    const result = await AdminNoteModel.updateOne({ _id: noteId(data), deleted: false }, {
      $set: { lastCheckedAt: now, reminderDate: nextNoteReview(now), completed: false },
    });
    if (!result.matchedCount) throw new AdminInputError("یادداشت یافت نشد؛ صفحه را تازه کنید.");
    revalidatePath("/admin/notes");
    return { success: "بررسی ثبت شد؛ یادآوری بعدی برای یک هفته دیگر تنظیم شد." };
  } catch (error) { return failure(error); }
}

export async function deleteAdminNote(_: ActionResult, data: FormData): Promise<ActionResult> {
  try {
    await authorize();
    const result = await AdminNoteModel.updateOne({ _id: noteId(data), deleted: false }, { $set: { deleted: true } });
    if (!result.matchedCount) throw new AdminInputError("یادداشت یافت نشد؛ صفحه را تازه کنید.");
    revalidatePath("/admin/notes");
    return { success: "یادداشت حذف شد." };
  } catch (error) { return failure(error); }
}
