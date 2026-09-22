import assert from "node:assert/strict";
import { test } from "node:test";
import { defaultAdminNotes, nextNoteReview, noteDate, noteNeedsAttention, tehranNoteDate, validateAdminNote } from "../src/lib/admin-notes";

function form(values: Record<string, string> = {}) {
  const data = new FormData();
  for (const [key, value] of Object.entries({ title: "تمدید دامنه", ...values })) data.set(key, value);
  return data;
}

test("notes accept optional dates and reject invalid dates, unsafe links and oversized content", () => {
  assert.deepEqual(validateAdminNote(form()), {
    title: "تمدید دامنه", body: "", url: "", reminderDate: "", renewalDate: "", completed: false,
  });
  assert.equal(noteDate("2028-02-29"), "2028-02-29");
  for (const date of ["2026-02-29", "2026-04-31", "2026-13-01", "2026-00-01", "2026-1-01", "not-a-date", "0000-01-01"])
    assert.throws(() => validateAdminNote(form({ renewalDate: date })));
  for (const url of ["javascript:alert(1)", "data:text/html,hello", "//evil.test", "https://user:password@example.com"])
    assert.throws(() => validateAdminNote(form({ url })));
  assert.throws(() => validateAdminNote(form({ title: "  " })));
  assert.throws(() => validateAdminNote(form({ body: "x".repeat(5001) })));
  assert.equal(validateAdminNote(form({ completed: "on", url: "https://hostiran.net/" })).completed, true);
});

test("weekly reviews use the Tehran calendar day across month and year boundaries", () => {
  const now = new Date("2026-12-31T21:00:00Z");
  assert.equal(tehranNoteDate(now), "2027-01-01");
  assert.equal(nextNoteReview(now), "2027-01-08");
  assert.equal(nextNoteReview(new Date("2028-02-24T12:00:00Z")), "2028-03-02");
});

test("an expiry stays due even after a weekly check; completed notes no longer need attention", () => {
  const today = "2026-09-22";
  assert.equal(noteNeedsAttention({ completed: false }, today), false);
  assert.equal(noteNeedsAttention({ completed: false, reminderDate: today }, today), true);
  assert.equal(noteNeedsAttention({ completed: false, reminderDate: "2026-09-23" }, today), false);
  assert.equal(noteNeedsAttention({ completed: false, reminderDate: "2026-09-29", renewalDate: "2026-09-21" }, today), true);
  assert.equal(noteNeedsAttention({ completed: true, renewalDate: "2026-09-21" }, today), false);
});

test("starter service notes have stable unique identities and safe editable links", () => {
  assert.equal(new Set(defaultAdminNotes.map(note => note._id)).size, defaultAdminNotes.length);
  for (const note of defaultAdminNotes) assert.doesNotThrow(() => validateAdminNote(form(note)));
  for (const id of ["service-liara", "service-nerkh", "service-gapgpt", "service-hostiran", "service-zarinpal"])
    assert.ok(defaultAdminNotes.some(note => note._id === id));
});
