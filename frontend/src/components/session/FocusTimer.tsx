"use client";

import { useEffect } from "react";
import { Pause, Play } from "lucide-react";
import { clock, useCountdown } from "./useCountdown";

/** The session's clock. It never stops you in the middle of a step. */
export function FocusTimer({ minutes }: { minutes: number }) {
  const { left, running, start, pause } = useCountdown(minutes * 60);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => start(), []);

  if (left === 0) return <span role="status" className="px-2 text-sm font-semibold whitespace-nowrap text-accent">Time is up, finish this step</span>;
  return (
    <button onClick={running ? pause : start} aria-label={`${clock(left)} left. ${running ? "Pause" : "Continue"}`} className="btn-ghost btn-sm px-2.5 tabular-nums">
      {running ? <Pause className="size-4" /> : <Play className="size-4" />} {clock(left)}
    </button>
  );
}

/** Five minutes away from the screen, so the next session is worth something. */
export function Break() {
  const { left, running, start, pause } = useCountdown(5 * 60);
  if (left === 0) return <p role="status" className="card p-5 font-semibold">Break is over. You can stop here, or do one more.</p>;
  if (!running && left === 300) return <button onClick={start} className="btn-secondary">Take a 5 minute break</button>;
  return (
    <div className="card flex items-center gap-4 p-5 text-left">
      <span className="text-3xl font-semibold tabular-nums">{clock(left)}</span>
      <p className="flex-1 text-sm text-fg-muted">Stand up, drink some water, look out of a window.</p>
      <button onClick={running ? pause : start} className="btn-ghost btn-sm">{running ? "Pause" : "Continue"}</button>
    </div>
  );
}
