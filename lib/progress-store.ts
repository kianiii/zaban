import { priorLessonIds, PLAN_START, schedule } from "./schedule";
import { addDays, isoDate, parseIso } from "./jalali";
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

export function migrateProgress(state: ProgressState): ProgressState {
  const current = isoDate(PLAN_START);
  const previous = state.planStart || "2026-10-25";
  if (previous === current) return state;
  const days = Math.round((PLAN_START.getTime() - parseIso(previous).getTime()) / 86400000);
  const shift = (id: string) => /^\d{4}-\d{2}-\d{2}:/.test(id)
    ? `${isoDate(addDays(parseIso(id.slice(0, 10)), days))}${id.slice(10)}` : id;
  return {
    ...state,
    planStart: current,
    completed: state.completed.map(shift),
    notes: Object.fromEntries(Object.entries(state.notes).map(([id, note]) => [shift(id), note])),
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

export const isPages = process.env.NEXT_PUBLIC_PAGES === "true";
const tokenKey = "eteach_github_token";
const localKey = "eteach_progress";
const githubUrl = "https://api.github.com/repos/kianiii/zaban/contents/data/progress.json";

export function getToken() {
  return typeof window === "undefined" ? "" : localStorage.getItem(tokenKey) || "";
}

export function setToken(token: string) {
  if (token.trim()) localStorage.setItem(tokenKey, token.trim());
  else localStorage.removeItem(tokenKey);
}

function readLocal(): ProgressState | null {
  const raw = localStorage.getItem(localKey);
  return raw ? migrateProgress(JSON.parse(raw)) : null;
}

function saveLocal(state: ProgressState) {
  localStorage.setItem(localKey, JSON.stringify(state));
  return state;
}

function newest(remote: ProgressState, local: ProgressState | null) {
  return local && Date.parse(local.updatedAt) > Date.parse(remote.updatedAt) ? local : remote;
}

function githubHeaders(token: string) {
  return {
    Accept: "application/vnd.github+json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

async function readPagesGithub(token: string) {
  const res = await fetch(`${githubUrl}?ref=main`, { headers: githubHeaders(token), cache: "no-store" });
  if (!res.ok) throw new Error("GitHub read failed");
  const result = await res.json() as { content: string; sha: string };
  const bytes = Uint8Array.from(atob(result.content), char => char.charCodeAt(0));
  return { state: migrateProgress(JSON.parse(new TextDecoder().decode(bytes))), sha: result.sha };
}

async function loadPagesProgress() {
  const local = readLocal();
  const token = getToken();
  try {
    const { state } = await readPagesGithub(token);
    return saveLocal(newest(state, local));
  } catch (error) {
    if (token) throw error;
    return local ?? emptyProgress();
  }
}

async function persistPagesTask(taskId: string, done: boolean) {
  const task = schedule.flatMap(day => day.tasks).find(item => item.id === taskId);
  if (!task) throw new Error("Invalid task");
  const token = getToken();
  const local = readLocal();
  if (!token) {
    const state = local ?? await loadPagesProgress();
    return saveLocal(setTaskDone(state, task, done));
  }
  for (let attempt = 0; attempt < 4; attempt++) {
    const { state, sha } = await readPagesGithub(token);
    const next = setTaskDone(newest(state, local), task, done);
    const bytes = new TextEncoder().encode(JSON.stringify(next, null, 2));
    const content = btoa(Array.from(bytes, byte => String.fromCharCode(byte)).join(""));
    const res = await fetch(githubUrl, {
      method: "PUT",
      headers: { ...githubHeaders(token), "Content-Type": "application/json" },
      body: JSON.stringify({ message: "Update study progress", branch: "main", sha, content }),
    });
    if (res.ok) return saveLocal(next);
    if (res.status !== 409) throw new Error("GitHub write failed");
  }
  throw new Error("Concurrent progress update; retry");
}

export const loadProgress = () => isPages ? loadPagesProgress() : requestProgress();
export const persistTask = (taskId: string, done: boolean) => isPages ? persistPagesTask(taskId, done) : requestProgress({ taskId, done });