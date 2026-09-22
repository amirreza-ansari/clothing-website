export type MentorStep = {
  id: string;
  title: string;
  description: string;
  target: string;
  kind?: "read" | "fields" | "select" | "save";
  /** Resolve the target inside the record explicitly selected by the learner. */
  record?: boolean;
  /** Only explicit UI preparation is allowed; never invoke a mutation. */
  prepare?: { tab: string } | { details: string };
  route?: string;
  event?: string;
  prerequisite?: string;
};
export type MentorLesson = {
  id: string;
  version: number;
  section: string;
  title: string;
  description: string;
  route: string;
  steps: MentorStep[];
};
export type LessonProgress = {
  version: number;
  step: string;
  status: "paused" | "reviewed" | "practiced";
  reviewed: boolean;
};
export type MentorProgress = { invited: boolean; lessons: Record<string, LessonProgress> };
