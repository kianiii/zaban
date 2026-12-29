"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { DayPlan, ProgressState } from "./types";
import { computeStats } from "./stats";
import { nearestPlanDay, schedule } from "./schedule";
import { todayIso } from "./jalali";
import { emptyProgress, loadProgress, persistTask } from "./progress-store";

type Payload = {
  progress: ProgressState;
  stats: ReturnType<typeof computeStats>;
  today: DayPlan;
  todayIso: string;
  schedule: DayPlan[];
};

function payload(progress: ProgressState): Payload {
  const iso = todayIso();
  return { progress, stats: computeStats(progress), today: nearestPlanDay(iso), todayIso: iso, schedule };
}

export function useProgress() {
  const [data, setData] = useState<Payload | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const savingRef = useRef(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setData(payload(await loadProgress()));
    } catch {
      setError("ارتباط با حافظه سرور برقرار نشد. دوباره تلاش کن.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  async function toggle(taskId: string) {
    if (!data || loading || savingRef.current) return;
    savingRef.current = true;
    setSaving(true);
    setError("");
    try {
      setData(payload(await persistTask(taskId, !data.progress.completed.includes(taskId))));
    } catch {
      setError("ذخیره در سرور ناموفق بود. دوباره تلاش کن.");
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  }

  return { data: data ?? payload(emptyProgress()), loading, saving, error, toggle, reload: load };
}