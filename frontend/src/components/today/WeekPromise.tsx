"use client";

import { useEffect, useState } from "react";
import clsx from "clsx";
import { api } from "@/lib/api";
import { DEFAULT_GOAL } from "@/lib/session";
import type { TodayView } from "@/lib/types";
import { shareToday } from "./WeekLine";

/** How many days a week you promise to study. One bad day does not break it. */
export function WeekPromise() {
  const [data, setData] = useState<TodayView | null>(null);
  const [error, setError] = useState<string | null>(null);
  const goal = data ? data.weeklyGoal ?? DEFAULT_GOAL : null;

  useEffect(() => {
    api<TodayView>("/today").then(setData).catch((e: Error) => setError(e.message));
  }, []);

  async function save(days: number) {
    if (!data) return;
    setError(null);
    try {
      await api("/today/goal", { method: "PUT", body: JSON.stringify({ days }) });
      const next = { ...data, weeklyGoal: days };
      setData(next);
      shareToday(next);
    } catch (e) {
      setError(`Your promise was not saved: ${(e as Error).message}`);
    }
  }

  return (
    <section id="promise" className="card mt-6 scroll-mt-20 p-5">
      <h2>Weekly promise</h2>
      <p className="mt-1 text-sm text-fg-muted">Days you will study each week. Pick a number you can keep even in a bad week.</p>
      <div role="group" aria-label="Days each week" className="mt-4 grid max-w-sm grid-cols-7 gap-1.5">
        {[1, 2, 3, 4, 5, 6, 7].map((n) => (
          <button key={n} disabled={!data} onClick={() => save(n)} aria-pressed={n === goal} aria-label={`${n} day${n === 1 ? "" : "s"}`}
            className={clsx("h-10 rounded-lg text-sm font-medium", n === goal ? "bg-accent-strong text-on-strong" : "bg-bg-hover text-fg-muted hover:text-fg")}>
            {n}
          </button>
        ))}
      </div>
      {error && <p role="alert" className="mt-3 text-sm text-danger">{error}</p>}
    </section>
  );
}
