"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import clsx from "clsx";
import { api } from "@/lib/api";
import { DEFAULT_GOAL, trainedThisWeek } from "@/lib/session";
import type { TodayView } from "@/lib/types";

const EVENT = "academy:today";

/** Tells the week line about fresher data, so it does not have to ask the server again. */
export const shareToday = (d: TodayView) => window.dispatchEvent(new CustomEvent<TodayView>(EVENT, { detail: d }));

/** This week's promise in one line. Leads to the setting that changes it. */
export function WeekLine({ className, today }: { className?: string; /** Given by a page that already has it. */ today?: TodayView }) {
  const [loaded, setData] = useState<TodayView | null>(null);
  const data = today ?? loaded;

  useEffect(() => {
    let shared = false;
    const onToday = (e: Event) => {
      shared = true;
      setData((e as CustomEvent<TodayView>).detail);
    };
    window.addEventListener(EVENT, onToday);
    // The Today page loads the same data and shares it.
    if (!window.location.pathname.startsWith("/today")) {
      api<TodayView>("/today").then((d) => { if (!shared) setData(d); }).catch(() => {}); // the line is optional
    }
    return () => window.removeEventListener(EVENT, onToday);
  }, []);

  if (!data) return null;
  const goal = data.weeklyGoal ?? DEFAULT_GOAL;
  const { done } = trainedThisWeek(data);
  return (
    <Link href="/settings#promise" title="Change your weekly promise" className={clsx("block text-[0.8125rem] text-fg-muted hover:text-fg", className)}>
      This week, {done} of {goal} days
      <span aria-hidden className="mt-2 flex gap-1">
        {Array.from({ length: goal }, (_, i) => <span key={i} className={clsx("h-1 flex-1 rounded-full", i < done ? "bg-accent-strong" : "bg-track")} />)}
      </span>
    </Link>
  );
}
