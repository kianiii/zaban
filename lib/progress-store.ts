import { priorLessonIds, PLAN_START } from "./schedule";
import { isoDate } from "./jalali";
import type { ProgressState, Task } from "./types";

export function emptyProgress(): ProgressState {
  return {
    planStart: isoDate(PLAN_START),
    completed: [],
    lessonFirstDone: [...priorLessonIds],
    lessonSecondDone: [],
    notes: {},
    updatedAt: new Date().toISOString(),
  };
}

export function setTaskDone(state: ProgressState, task: Task, done: boolean): ProgressState {
  const completed = new Set(state.completed);
  if (done) completed.add(task.id);
  else completed.delete(task.id);
  const next = { ...state, completed: [...completed], updatedAt: new Date().toISOString() };
  if (task.lessonId && (task.kind === "new" || task.kind === "second")) {
    const key = task.kind === "new" ? "lessonFirstDone" : "lessonSecondDone";
    const lessons = new Set(state[key]);
    if (done) lessons.add(task.lessonId);
    else lessons.delete(task.lessonId);
    next[key] = [...lessons].sort((a, b) => a - b);
  }
  return next;
}

async function requestProgress(body?: { taskId: string; done: boolean }): Promise<ProgressState> {
  const response = await fetch("/api/progress/", {
    cache: "no-store",
    ...(body ? {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    } : {}),
  });
  if (!response.ok) throw new Error("Progress server unavailable");
  return response.json();
}

export const loadProgress = () => requestProgress();
export const persistTask = (taskId: string, done: boolean) => requestProgress({ taskId, done });