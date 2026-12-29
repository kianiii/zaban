import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "fs";
import path from "path";
import { addDays, isoDate, parseIso } from "./jalali";
import { emptyProgress, setTaskDone } from "./progress-store";
import { PLAN_START } from "./schedule";
import type { ProgressState, Task } from "./types";

const owner = process.env.GITHUB_OWNER || "kianiii";
const repo = process.env.GITHUB_REPO || "zaban";
const branch = process.env.GITHUB_BRANCH || "main";
const remotePath = process.env.GITHUB_PROGRESS_PATH || "data/progress.json";
const token = process.env.GITHUB_TOKEN;
const filePath = process.env.PROGRESS_FILE || path.join(process.cwd(), "data", "progress.json");
const url = `https://api.github.com/repos/${owner}/${repo}/contents/${remotePath}`;
const headers = () => ({
  Authorization: `Bearer ${token}`,
  Accept: "application/vnd.github+json",
  "X-GitHub-Api-Version": "2022-11-28",
});

function migrate(state: ProgressState): ProgressState {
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

async function readGithub(): Promise<{ state: ProgressState; sha: string }> {
  const response = await fetch(`${url}?ref=${encodeURIComponent(branch)}`, { headers: headers(), cache: "no-store" });
  if (!response.ok) throw new Error(`GitHub read failed (${response.status})`);
  const data = await response.json() as { content: string; sha: string };
  return { state: migrate(JSON.parse(Buffer.from(data.content, "base64").toString("utf8"))), sha: data.sha };
}

function checkFileStorage() {
  if (process.env.NODE_ENV === "production" && !process.env.PROGRESS_FILE) {
    throw new Error("Configure GITHUB_TOKEN or a persistent PROGRESS_FILE");
  }
}

function readLocal(): ProgressState {
  checkFileStorage();
  return existsSync(filePath) ? migrate(JSON.parse(readFileSync(filePath, "utf8"))) : emptyProgress();
}

export async function readProgress(): Promise<ProgressState> {
  return token ? (await readGithub()).state : readLocal();
}

export async function updateTask(task: Task, done: boolean): Promise<ProgressState> {
  if (!token) {
    const next = setTaskDone(readLocal(), task, done);
    mkdirSync(path.dirname(filePath), { recursive: true });
    const temporary = `${filePath}.tmp`;
    writeFileSync(temporary, JSON.stringify(next, null, 2), "utf8");
    renameSync(temporary, filePath);
    return next;
  }
  for (let attempt = 0; attempt < 4; attempt++) {
    const { state, sha } = await readGithub();
    if (state.completed.includes(task.id) === done) return state;
    const next = setTaskDone(state, task, done);
    const response = await fetch(url, {
      method: "PUT",
      headers: { ...headers(), "Content-Type": "application/json" },
      body: JSON.stringify({ message: "Update study progress", branch, sha,
        content: Buffer.from(JSON.stringify(next, null, 2)).toString("base64") }),
    });
    if (response.ok) return next;
    if (response.status !== 409) throw new Error(`GitHub write failed (${response.status})`);
  }
  throw new Error("Concurrent progress update; retry");
}