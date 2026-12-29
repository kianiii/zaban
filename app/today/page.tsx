"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { TaskList } from "@/components/TaskList";
import { useProgress } from "@/lib/useProgress";
import { findDay, nearestPlanDay } from "@/lib/schedule";
import { dayWithRollover } from "@/lib/rollover";

function TodayInner() {
  const { data, toggle, loading, saving, error, reload } = useProgress();
  const params = useSearchParams();
  const selected = params.get("d");
  const base = (selected && findDay(selected)) || nearestPlanDay(data.todayIso);
  const day = dayWithRollover(data.schedule, data.progress.completed, base.iso);
  return <>
    {error ? <p role="alert" className="subtitle">{error} <button onClick={reload}>تلاش مجدد</button></p> : null}
    {loading || saving ? <p className="subtitle">{saving ? "در حال ذخیره در سرور..." : "در حال بارگذاری..."}</p> : null}
    <TaskList day={day} completed={data.progress.completed} onToggle={toggle} disabled={loading || saving || !!error} />
  </>;
}

export default function TodayPage() {
  return (
    <Suspense fallback={<div className="text-[var(--muted)]">در حال بارگذاری برنامه امروز...</div>}>
      <TodayInner />
    </Suspense>
  );
}
