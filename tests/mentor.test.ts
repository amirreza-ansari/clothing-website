import assert from "node:assert/strict";
import test from "node:test";
import { mentorLessons, mentorSections, sectionForPath } from "../src/lib/mentor/lessons";
import { parseProgress, resumeIndex } from "../src/lib/mentor/progress";
import { acceptsSuccess, completionStatus, prerequisiteLesson } from "../src/lib/mentor/engine";
const get = (id: string) => mentorLessons.find((lesson) => lesson.id === id)!;

test("all sections have introductions and tasks; identifiers and prerequisites are valid", () => {
  assert.equal(new Set(mentorLessons.map((lesson) => lesson.id)).size, mentorLessons.length);
  for (const [section] of mentorSections) {
    assert.ok(get(`${section}-intro`));
    assert.ok(mentorLessons.some((lesson) => lesson.section === section && !lesson.id.endsWith("-intro")));
    assert.equal(sectionForPath(`/admin/${section}/record`), section);
    assert.equal(sectionForPath(`/admin/${section}other`), undefined);
  }
  for (const lesson of mentorLessons) {
    assert.equal(new Set(lesson.steps.map((step) => step.id)).size, lesson.steps.length, lesson.id);
    for (const step of lesson.steps) {
      assert.ok(step.target && step.title && step.description);
      if (step.kind === "save") assert.ok(step.event);
      if (step.prerequisite) assert.ok(get(step.prerequisite));
    }
  }
});
test("success is scoped to the expected operation and selected target", () => {
  const save = get("products-create").steps.at(-1)!;
  assert.equal(acceptsSuccess(save, "product", true), true);
  assert.equal(acceptsSuccess(save, "product", false), false);
  assert.equal(acceptsSuccess(save, "category", true), false);
  assert.equal(acceptsSuccess(get("products-create").steps[0], "product", true), false);
});
test("review opt-out can never be recorded as practiced", () => {
  assert.equal(completionStatus(get("products-create"), true), "reviewed");
  assert.equal(completionStatus(get("products-create"), false), "practiced");
  assert.equal(completionStatus(get("products-intro"), false), "reviewed");
});
test("reload returns to record selection or form prerequisites, preserving read checkpoints", () => {
  for (const lesson of mentorLessons.filter((lesson) => lesson.steps.some((step) => step.kind === "select"))) {
    const last = lesson.steps.at(-1)!;
    assert.equal(lesson.steps[resumeIndex(lesson, last.id)].kind, "select", lesson.id);
  }
  assert.equal(resumeIndex(get("products-create"), "save"), 0);
  assert.equal(resumeIndex(get("products-intro"), "intro-1"), 1);
  assert.equal(resumeIndex(get("products-create"), "removed-step"), 0);
});
test("prerequisites offer relevant creation lessons and never fabricate orders or customers", () => {
  assert.equal(prerequisiteLesson(get("products-edit"), get("products-edit").steps[0]), "products-create");
  assert.equal(prerequisiteLesson(get("orders-fulfill"), get("orders-fulfill").steps[0]), undefined);
  assert.equal(prerequisiteLesson(get("products-create"), get("products-create").steps.find((s) => s.id === "brand")!), "brands-create");
});
test("persistence whitelists progress only; corrupt, obsolete and incompatible data is ignored", () => {
  const lesson = get("products-create");
  const saved = { version: lesson.version, step: "save", status: "paused", reviewed: false };
  const parsed = parseProgress(JSON.stringify({ invited: true, secret: "private", lessons: {
    [lesson.id]: { ...saved, recordKey: "private", customer: "private", formValues: { name: "private" } },
    unknown: saved,
  } }), mentorLessons);
  assert.deepEqual(parsed, { invited: true, lessons: { [lesson.id]: saved } });
  for (const raw of [null, "{", "null", '"bad"', "[]"]) assert.deepEqual(parseProgress(raw, mentorLessons), { invited: false, lessons: {} });
  for (const invalid of [{ version: 999 }, { step: "missing" }, { status: "done" }, { reviewed: "false" }]) {
    assert.deepEqual(parseProgress(JSON.stringify({ lessons: { [lesson.id]: { ...saved, ...invalid } } }), mentorLessons).lessons, {});
  }
});
