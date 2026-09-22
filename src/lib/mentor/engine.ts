import type { MentorLesson, MentorStep } from "./types";

/** A resumed record lesson always asks the learner to select the record again. */
export function checkpointIndex(lesson: MentorLesson, stepId?: string): number {
  const index = lesson.steps.findIndex((step) => step.id === stepId);
  if (index < 0) return 0;
  const selection = lesson.steps.slice(0, index + 1).findLastIndex((step) => step.kind === "select");
  if (selection >= 0) return selection;
  if (lesson.steps.slice(0, index + 1).some((step) => step.kind === "fields" || step.kind === "save" || step.route)) return 0;
  return index;
}
export function acceptsSuccess(step: MentorStep, eventId: string, belongsToTarget: boolean) {
  return step.kind === "save" && step.event === eventId && belongsToTarget;
}
export function completionStatus(lesson: MentorLesson, reviewed: boolean) {
  return !reviewed && lesson.steps.some((step) => step.kind === "save") ? "practiced" : "reviewed";
}
export function prerequisiteLesson(lesson: MentorLesson, step: MentorStep): string | undefined {
  if (lesson.id === "blog-categories-edit") return "blog-categories";
  if (lesson.id === "blog-comments") return undefined;
  return step.prerequisite ?? (step.kind === "select" ? {
    products: "products-create", brands: "brands-create", categories: "categories-create",
    coupons: "coupons-create", notes: "notes-create", blog: "blog-create",
  }[lesson.section] : undefined);
}
