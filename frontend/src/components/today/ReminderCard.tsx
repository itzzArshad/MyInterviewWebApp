"use client";

import { useEffect, useState } from "react";
import { BellRing } from "lucide-react";

const KEY = "academy.reminderTime";

const pad = (n: number) => String(n).padStart(2, "0");

/** Picks a daily time and adds it to the phone's calendar: a fixed time is what makes a habit stick. */
export function ReminderCard() {
  const [time, setTime] = useState("20:00");
  const [saved, setSaved] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [href, setHref] = useState("");

  useEffect(() => {
    try {
      const t = localStorage.getItem(KEY);
      if (t) {
        setTime(t);
        setSaved(t);
      }
    } catch {
      /* storage unavailable */
    }
  }, []);

  useEffect(() => {
    const d = new Date();
    setHref(`/reminder?time=${time}&date=${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`);
  }, [time]);

  function remember() {
    try {
      localStorage.setItem(KEY, time);
    } catch {
      /* storage unavailable */
    }
    // After the click, so the link still opens.
    setTimeout(() => {
      setSaved(time);
      setEditing(false);
    }, 500);
  }

  if (saved && !editing) {
    return (
      <p className="flex items-center gap-2 text-fg-muted">
        <BellRing className="size-4" /> Your training time is {saved}
        <button onClick={() => setEditing(true)} className="text-fg underline underline-offset-4">Change</button>
      </p>
    );
  }

  return (
    <section className="border-t-4 border-fg pt-5">
      <h2 className="text-3xl">Pick one time, every day</h2>
      <p className="mt-2 max-w-prose text-fg-muted">
        Attach it to something you already do, like right after dinner. This adds a daily alert to your calendar that opens a 5 minute session.
        {saved && " Delete the old event from your calendar after changing the time."}
      </p>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <input type="time" aria-label="Training time" value={time} onChange={(e) => e.target.value && setTime(e.target.value)} className="field w-auto" />
        <a href={href} onClick={remember} className="btn-primary">Add to my calendar</a>
      </div>
    </section>
  );
}
