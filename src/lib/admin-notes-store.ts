import "server-only";
import { AdminNoteModel } from "@/models/AdminNote";
import { defaultAdminNotes } from "@/lib/admin-notes";

/** Stable primary keys and insert-only writes preserve edits and deletion tombstones. */
export async function ensureDefaultAdminNotes() {
  await Promise.all(defaultAdminNotes.map(async (note) => {
    try {
      await AdminNoteModel.updateOne({ _id: note._id }, { $setOnInsert: note }, {
        upsert: true, timestamps: false, setDefaultsOnInsert: true,
      });
    } catch (error) {
      // Another first visit may have inserted the same primary key concurrently.
      if (!(error && typeof error === "object" && "code" in error && error.code === 11000)) throw error;
    }
  }));
}
