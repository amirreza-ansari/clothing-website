import type { MentorLesson, MentorProgress } from "./types";
export const MENTOR_STORAGE_KEY = "lapiran-admin-mentor-v1";
export function parseProgress(raw: string | null, lessons: MentorLesson[]): MentorProgress {
  const clean: MentorProgress = { invited: false, lessons: {} };
  try {
    const value = JSON.parse(raw ?? "null");
    if (!value || typeof value !== "object") return clean;
    clean.invited = value.invited === true;
    for (const lesson of lessons) {
      const saved = value.lessons?.[lesson.id];
      if (saved?.version === lesson.version && lesson.steps.some((s) => s.id === saved.step) &&
        ["paused", "reviewed", "practiced"].includes(saved.status) && typeof saved.reviewed === "boolean") {
        clean.lessons[lesson.id] = { version: saved.version, step: saved.step, status: saved.status, reviewed: saved.reviewed };
      }
    }
  } catch { /* Corrupt or unavailable storage must not prevent using the dashboard. */ }
  return clean;
}
export { checkpointIndex as resumeIndex } from "./engine";
