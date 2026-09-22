import { redirect } from "next/navigation";
import { ArrowUpLeft, NotebookPen, Plus } from "lucide-react";
import { PageHeading, Field, Badge, EmptyState } from "@/components/admin/AdminUI";
import ActionForm from "@/components/admin/ActionForm";
import { saveAdminNote, checkAdminNote, deleteAdminNote } from "@/app/admin/note-actions";
import { isAdminRequest } from "@/lib/admin-auth";
import { connectDB } from "@/lib/db";
import { ensureDefaultAdminNotes } from "@/lib/admin-notes-store";
import { noteNeedsAttention, tehranNoteDate } from "@/lib/admin-notes";
import { AdminNoteModel, type AdminNoteDocument } from "@/models/AdminNote";

function displayDate(value: string) {
  return new Date(`${value}T12:00:00Z`).toLocaleDateString("fa-IR", { timeZone: "Asia/Tehran" });
}
function NoteFields({ note }: { note?: AdminNoteDocument }) {
  return <>
    {note && <input type="hidden" name="id" value={note._id} />}
    <Field label="عنوان"><input name="title" required maxLength={160} defaultValue={note?.title} /></Field>
    <Field label="متن یادداشت"><textarea name="body" rows={4} maxLength={5000} defaultValue={note?.body} /></Field>
    <Field label="پیوند وب‌سایت (اختیاری)"><input name="url" dir="ltr" maxLength={2000} defaultValue={note?.url} placeholder="https://" /></Field>
    <div className="grid gap-4 sm:grid-cols-2">
      <Field label="تاریخ یادآوری (میلادی، اختیاری)"><input type="date" name="reminderDate" dir="ltr" min="1900-01-01" max="9999-12-31" defaultValue={note?.reminderDate} /></Field>
      <Field label="تاریخ تمدید / انقضا (میلادی، اختیاری)"><input type="date" name="renewalDate" dir="ltr" min="1900-01-01" max="9999-12-31" defaultValue={note?.renewalDate} /></Field>
    </div>
    <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="completed" defaultChecked={note?.completed} />انجام شده</label>
  </>;
}

export default async function NotesPage() {
  if (!(await isAdminRequest())) redirect("/admin/login");
  await connectDB();
  await ensureDefaultAdminNotes();
  const today = tehranNoteDate();
  const notes = await AdminNoteModel.find({ deleted: false }).sort({ completed: 1, createdAt: -1, _id: 1 }).lean();
  notes.sort((a, b) => Number(noteNeedsAttention(b, today)) - Number(noteNeedsAttention(a, today)));
  const due = notes.filter((note) => noteNeedsAttention(note, today)).length;
  return <>
    <PageHeading title="یادداشت‌ها و یادآوری‌ها" description="کارهای مهم، اعتبار سرویس‌ها و تمدید دامنه را اینجا پیگیری کنید." action={<Badge tone={due ? "orange" : "blue"}>{due.toLocaleString("fa-IR")} یادآوری سررسیدشده</Badge>} />
    <div className="mb-6 rounded-2xl border border-primary/20 bg-primary/5 p-4 text-sm leading-7">
      <p>سرویس‌های اولیه فروشگاه در این فهرست قرار دارند؛ می‌توانید آن‌ها را ویرایش یا حذف کنید و یادداشت تازه بسازید.</p>
      <p className="text-muted-foreground">اعتبار و تاریخ انقضا را در وب‌سایت هر سرویس بررسی و اینجا ثبت کنید. یادآوری‌ها فقط در این صفحه نمایش داده می‌شوند؛ موجودی و وضعیت اشتراک به‌صورت خودکار بررسی نمی‌شود.</p>
    </div>
    <details data-mentor="create" className="admin-panel mb-6">
      <summary className="flex cursor-pointer items-center gap-2 font-bold text-primary"><Plus className="size-5" />افزودن یادداشت</summary>
      <ActionForm mentorId="note" action={saveAdminNote} label="ایجاد یادداشت" className="mt-5" focusErrors><NoteFields /></ActionForm>
    </details>
    {!notes.length ? <EmptyState text="یادداشتی ندارید؛ اولین یادداشت را اضافه کنید." /> : <div className="grid items-start gap-5 xl:grid-cols-2">
      {notes.map((note) => <article data-mentor-record={note._id} key={note._id} className="admin-panel min-w-0">
        <div className="flex items-start gap-3">
          <NotebookPen className="mt-1 size-5 shrink-0 text-primary" />
          <h2 className="min-w-0 flex-1 break-words font-bold">{note.title}</h2>
          <Badge tone={note.completed ? "green" : noteNeedsAttention(note, today) ? "orange" : "gray"}>{note.completed ? "انجام شده" : noteNeedsAttention(note, today) ? "نیازمند پیگیری" : "در انتظار پیگیری"}</Badge>
        </div>
        {note.body && <p className="mt-4 whitespace-pre-wrap break-words text-sm leading-8 text-muted-foreground">{note.body}</p>}
        {note.url && <a href={note.url} target="_blank" rel="noopener noreferrer" className="mt-4 inline-flex items-center gap-2 text-sm font-bold text-primary">رفتن به وب‌سایت<ArrowUpLeft className="size-4" /></a>}
        <dl className="my-5 space-y-2 text-xs text-muted-foreground">
          <div className="flex flex-wrap gap-2"><dt>یادآوری بعدی:</dt><dd>{note.reminderDate ? displayDate(note.reminderDate) : "تعیین نشده"}</dd></div>
          <div className="flex flex-wrap gap-2"><dt>تمدید / انقضا:</dt><dd>{note.renewalDate ? displayDate(note.renewalDate) : "تعیین نشده"}</dd></div>
          <div className="flex flex-wrap gap-2"><dt>آخرین بررسی:</dt><dd>{note.lastCheckedAt ? note.lastCheckedAt.toLocaleDateString("fa-IR", { timeZone: "Asia/Tehran" }) : "هنوز بررسی نشده"}</dd></div>
        </dl>
        {!note.completed && <ActionForm mentorId="note-check" action={checkAdminNote} label="بررسی شد؛ یادآوری هفته آینده"><input type="hidden" name="id" value={note._id} /></ActionForm>}
        <details className="mt-5 border-t border-border pt-4" key={`${note._id}-${note.updatedAt?.toISOString()}`}>
          <summary className="cursor-pointer text-sm font-bold">ویرایش یادداشت</summary>
          <ActionForm mentorId="note" action={saveAdminNote} className="mt-4" focusErrors><NoteFields note={note} /></ActionForm>
          <ActionForm mentorId="note-delete" action={deleteAdminNote} label="حذف یادداشت" confirm="این یادداشت حذف شود؟" className="mt-4"><input type="hidden" name="id" value={note._id} /></ActionForm>
        </details>
      </article>)}
    </div>}
  </>;
}
