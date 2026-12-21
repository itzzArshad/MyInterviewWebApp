"use client";

import { useCallback, useEffect, useState } from "react";

/** Counts down in real time, so it stays right when the phone sleeps or the tab is in the background. */
export function useCountdown(seconds: number) {
  const [left, setLeft] = useState(seconds);
  const [end, setEnd] = useState<number | null>(null);
  const running = end !== null;

  useEffect(() => {
    if (end === null) return;
    const tick = () => {
      const s = Math.max(0, Math.ceil((end - Date.now()) / 1000));
      setLeft(s);
      if (s === 0) setEnd(null);
    };
    tick();
    const id = setInterval(tick, 500);
    return () => clearInterval(id);
  }, [end]);

  const start = useCallback(() => setEnd((e) => e ?? Date.now() + left * 1000), [left]);
  const pause = useCallback(() => setEnd(null), []);
  return { left, running, start, pause };
}

export const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
