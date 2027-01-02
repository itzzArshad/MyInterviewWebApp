"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { api } from "@/lib/api";
import type { ConceptRef, Dashboard } from "@/lib/types";

/** What this page showed last, so coming back to it is instant. Refreshed in the background. */
let last: Dashboard | null = null;

export function DashboardView() {
  const [data, setData] = useState<Dashboard | null>(last);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api<Dashboard>("/dashboard")
      .then((d) => setData((last = d)))
      .catch((e: Error) => setError(e.message));
  }, []);

  if (error && !data) {
    return <div className="mx-auto max-w-5xl px-5 py-10 text-sm text-danger md:px-12">Could not load dashboard: {error}</div>;
  }
  if (!data) {
    return (
      <div className="flex items-center justify-center py-32 text-fg-faint">
        <Loader2 className="size-5 animate-spin" />
      </div>
    );
  }

  const { stats } = data;
  const numbers = [
    { value: `${stats.conceptsCompleted}`, label: `of ${stats.conceptsTotal} lessons finished` },
    { value: `${stats.streakDays}`, label: `day${stats.streakDays === 1 ? "" : "s"} in a row` },
    { value: stats.quizAveragePct == null ? "None" : `${stats.quizAveragePct}%`, label: stats.quizzesTaken ? `average over the last ${stats.quizzesTaken} quiz${stats.quizzesTaken === 1 ? "" : "zes"}` : "quizzes taken yet" },
    { value: `${stats.interviewReadinessPct}%`, label: "ready for an interview" },
  ];

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 md:px-8 md:py-10">
      <h1 className="title">Progress</h1>

      <dl className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {numbers.map((n) => (
          <div key={n.label} className="card flex flex-col-reverse justify-end p-5">
            <dt className="mt-1 text-fg-muted">{n.label}</dt>
            <dd className="text-3xl font-semibold tabular-nums">{n.value}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-3 grid gap-3 lg:grid-cols-2">
        <section className="card p-5 md:p-6">
          <h2 className="mb-4 text-lg">Your subjects</h2>
          <ul className="space-y-4">
            {data.subjects.map((s) => (
              <li key={s.slug}>
                {/* The bar is the whole subject: solid is finished, tinted is ready to read. */}
                <Link href={`/learn?subject=${s.slug}`} className="group block">
                  <span className="flex flex-wrap items-baseline justify-between gap-x-3">
                    <span className="font-semibold underline-offset-4 group-hover:underline">{s.title}</span>
                    <span className="text-sm text-fg-muted">{s.completed} finished, {s.published} added, {s.total} in all</span>
                  </span>
                  <span className="relative mt-2 block h-2.5 overflow-hidden rounded-full bg-bg-hover">
                    <span className="absolute inset-y-0 left-0 bg-accent opacity-30" style={{ width: `${(s.published / s.total) * 100}%` }} />
                    <span className="absolute inset-y-0 left-0 rounded-full bg-accent" style={{ width: `${(s.completed / s.total) * 100}%` }} />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section className="card p-5 md:p-6">
          <h2 className="mb-4 text-lg">The last 16 weeks</h2>
          <Heatmap activity={data.activity} />
        </section>

        <TopicList title="Weak spots" items={data.weakAreas} empty="Nothing is weak yet. Quizzes will show where to look." showMastery />
        <TopicList title="Bookmarked" items={data.bookmarks} empty="Bookmark a hard lesson and it waits here." />
      </div>
    </div>
  );
}

function TopicList({ title, items, empty, showMastery = false }: { title: string; items: ConceptRef[]; empty: string; showMastery?: boolean }) {
  return (
    <section className="card p-5 md:p-6">
      <h2 className="mb-3 text-lg">{title}</h2>
      {items.length === 0 ? (
        <p className="text-fg-muted">{empty}</p>
      ) : (
        <ul className="divide-y divide-border">
          {items.map((c) => (
            <li key={c.slug}>
              <Link href={`/learn/${c.slug}`} className="flex items-center gap-3 py-3 font-semibold underline-offset-4 hover:underline">
                <span className="flex-1">{c.title}</span>
                {showMastery && <span className="text-fg-muted tabular-nums">{c.mastery}%</span>}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/** GitHub-style 16×7 grid. Columns are weeks (oldest → newest), rows Mon→Sun. Strong = session finished. */
function Heatmap({ activity }: { activity: { date: string; completed: boolean }[] }) {
  const active = new Set(activity.map((d) => d.date));
  const done = new Set(activity.filter((d) => d.completed).map((d) => d.date));
  const today = new Date();
  const weeks = 16;
  const dow = (today.getDay() + 6) % 7; // 0 = Monday
  const start = new Date(today);
  start.setDate(today.getDate() - dow - (weeks - 1) * 7);

  const cols: { date: string; future: boolean; on: boolean; done: boolean }[][] = [];
  for (let w = 0; w < weeks; w++) {
    const col = [];
    for (let d = 0; d < 7; d++) {
      const dt = new Date(start);
      dt.setDate(start.getDate() + w * 7 + d);
      const iso = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}-${String(dt.getDate()).padStart(2, "0")}`;
      col.push({ date: iso, future: dt > today, on: active.has(iso), done: done.has(iso) });
    }
    cols.push(col);
  }

  return (
    <div>
      <div className="flex gap-[3px]">
        {cols.map((col, i) => (
          <div key={i} className="flex flex-1 flex-col gap-[3px]">
            {col.map((c) => (
              <div
                key={c.date}
                title={c.future ? undefined : `${c.date}${c.done ? " · trained" : c.on ? " · opened" : ""}`}
                className="aspect-square w-full rounded-[4px]"
                style={{
                  background: c.future ? "transparent" : c.done ? "var(--heat-1)" : c.on ? "var(--heat-half)" : "var(--heat-0)",
                }}
              />
            ))}
          </div>
        ))}
      </div>
      <p className="mt-3 text-fg-muted">
        {done.size} day{done.size === 1 ? "" : "s"} trained, {active.size} day{active.size === 1 ? "" : "s"} opened
      </p>
    </div>
  );
}
