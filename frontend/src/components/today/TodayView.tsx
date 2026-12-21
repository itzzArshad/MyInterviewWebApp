"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import clsx from "clsx";
import { ArrowRight, BookOpen, Brain, CheckCircle2, ChevronRight, Flame, Loader2, Mic, PenLine, RotateCcw } from "lucide-react";
import { api } from "@/lib/api";
import { isEmptyPlan, LENGTHS, nextMilestone, parseLength, planSession, type SessionLength } from "@/lib/session";
import type { TodayStep, TodayView as Today } from "@/lib/types";
import { CopyPromptButton } from "@/components/lesson/CopyPromptButton";
import { WeekStrip } from "@/components/session/WeekStrip";
import { ReminderCard } from "./ReminderCard";

const ICONS = { revise: RotateCcw, learn: BookOpen, think: Brain, explain: Mic } as const;
const LENGTH_KEY = "academy.sessionLength";

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
}

/** Home: one button that starts today's training, and proof that the days add up. */
export function TodayView() {
  const [data, setData] = useState<Today | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [len, setLen] = useState<SessionLength>(5);

  const load = useCallback(() => {
    api<Today>("/today")
      .then((d) => {
        // During a deploy the site can be newer than the server for a few minutes.
        if (!d.week) throw new Error("The server is still updating. Try again in a few minutes.");
        setData(d);
        setError(null);
      })
      .catch((e: Error) => setError(e.message));
  }, []);

  useEffect(() => {
    try {
      setLen(parseLength(localStorage.getItem(LENGTH_KEY) ?? undefined));
    } catch {
      /* storage unavailable */
    }
    load();
    window.addEventListener("focus", load); // refresh after returning to the app
    return () => window.removeEventListener("focus", load);
  }, [load]);

  const choose = (l: SessionLength) => {
    setLen(l);
    try {
      localStorage.setItem(LENGTH_KEY, String(l));
    } catch {
      /* storage unavailable */
    }
  };

  if (error && !data) {
    return (
      <div className="card p-6">
        <p className="font-semibold">Today could not be loaded</p>
        <p className="mt-1 text-sm text-fg-muted">{error}</p>
        <button onClick={load} className="btn-primary mt-4">Try again</button>
      </div>
    );
  }
  if (!data) return <div className="flex justify-center py-24 text-fg-muted"><Loader2 className="size-6 animate-spin" /></div>;

  return (
    <div className="space-y-5">
      <div>
        <p className="text-sm text-fg-muted">
          {new Date(data.date + "T00:00").toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" })}
        </p>
        <h1 className="mt-0.5 text-3xl font-bold md:text-4xl">{greeting()}</h1>
      </div>

      <StartCard data={data} len={len} onLen={choose} />
      <StreakCard data={data} />

      <section className="card overflow-hidden">
        <h2 className="px-5 pt-4 pb-1 font-semibold">{data.fullSession ? "Full session done" : "The full session"}</h2>
        <p className="px-5 pb-2 text-sm text-fg-muted">Any one of these makes today count. All four is a great day.</p>
        <ul>
          {data.steps.map((s) => <StepRow key={s.key} step={s} data={data} />)}
        </ul>
      </section>

      {data.readyLessons <= 2 && data.toPrepare && (
        <section className="card p-5">
          <h2 className="flex items-center gap-2 font-semibold"><PenLine className="size-4 text-accent" /> Prepare your next lesson</h2>
          <p className="mt-1 text-sm text-fg-muted">
            {data.readyLessons === 0 ? "You have no lessons left to study." : `Only ${data.readyLessons} ${data.readyLessons === 1 ? "lesson is" : "lessons are"} left to study.`}{" "}
            Next topic: <strong className="text-fg">{data.toPrepare.title}</strong>. Copy its prompt, send it to ChatGPT or Claude, then paste the answer.
          </p>
          <div className="mt-4 flex flex-wrap items-start gap-3">
            <CopyPromptButton slug={data.toPrepare.slug} />
            <Link href={`/learn/${data.toPrepare.slug}/edit`} className="btn-secondary btn-sm">Paste the answer</Link>
          </div>
        </section>
      )}

      <ReminderCard />
    </div>
  );
}

function StartCard({ data, len, onLen }: { data: Today; len: SessionLength; onLen: (l: SessionLength) => void }) {
  const plan = planSession(data, len);
  const contents = [
    plan.cards > 0 && `${plan.cards} revision card${plan.cards === 1 ? "" : "s"}`,
    plan.parts > 0 && data.learn && `${plan.parts === 1 ? "one short part" : `up to ${plan.parts} short parts`} of ${data.learn.title}`,
    plan.drill && "one problem to solve",
    plan.explain && "one answer out loud",
  ].filter(Boolean) as string[];

  return (
    <section className="hero rounded-3xl p-6 md:p-8">
      <h2 className="flex items-center gap-2 text-2xl font-bold md:text-3xl">
        {data.completed && <CheckCircle2 className="size-7 shrink-0" />}
        {data.completed ? "Today counts" : data.streak > 0 ? "Keep it going" : "Just start with five minutes"}
      </h2>
      <p className="mt-2 max-w-lg text-hero-muted">
        {isEmptyPlan(plan) ? "Everything for today is finished." : `Next: ${contents.join(", then ")}.`}
      </p>

      <div role="radiogroup" aria-label="Session length" className="mt-6 flex w-full max-w-sm gap-1 rounded-xl bg-black/20 p-1">
        {LENGTHS.map((l) => (
          <button
            key={l}
            role="radio"
            aria-checked={len === l}
            onClick={() => onLen(l)}
            className={clsx("flex-1 rounded-lg py-2 text-sm font-semibold transition", len === l ? "bg-white text-hero-ink" : "text-white hover:bg-white/10")}
          >
            {l} min
          </button>
        ))}
      </div>

      <Link href={`/train?len=${len}`} className="mt-4 flex w-full max-w-sm items-center justify-center gap-2 rounded-xl bg-start px-6 py-4 text-lg font-bold text-start-fg transition hover:brightness-105 active:scale-[0.99]">
        {data.completed ? "Train more" : "Start"} <ArrowRight className="size-5" />
      </Link>
    </section>
  );
}

function StreakCard({ data }: { data: Today }) {
  const goal = nextMilestone(data.streak);
  return (
    <section className="card p-5">
      <div className="mb-4 flex items-center gap-3">
        <Flame className={clsx("size-8 shrink-0", data.streak > 0 ? "fill-streak text-streak" : "text-fg-faint")} />
        <div>
          <p className="font-semibold">{data.streak > 0 ? `${data.streak} day streak` : "Your streak starts today"}</p>
          <p className="text-sm text-fg-muted">
            {data.streak > 0 ? `${goal - data.streak} more to reach ${goal}. ` : "First goal: 3 days. "}
            {data.restDayLeft ? "You can miss one day without losing it." : "Rest day used, so don't skip the next one."}
          </p>
        </div>
      </div>
      <WeekStrip week={data.week} />
    </section>
  );
}

function StepRow({ step, data }: { step: TodayStep; data: Today }) {
  const Icon = ICONS[step.key];
  const href = {
    revise: "/revision",
    learn: data.learn ? `/learn/${data.learn.slug}/read` : "/learn",
    think: "/train?only=drill",
    explain: data.explainKey ? `/interview/explain?key=${data.explainKey}` : "/interview",
  }[step.key];
  return (
    <li className="border-t border-border first:border-t-0">
      <Link href={href} className="flex items-center gap-3 px-5 py-3 transition hover:bg-bg-hover">
        {step.done ? <CheckCircle2 className="size-5 shrink-0 text-success" /> : <Icon className="size-5 shrink-0 text-accent" />}
        <span className="min-w-0 flex-1">
          <span className="block font-medium">{step.title}{step.done && <span className="sr-only"> (done)</span>}</span>
          <span className="block truncate text-sm text-fg-muted">{step.detail}</span>
        </span>
        <ChevronRight className="size-4 shrink-0 text-fg-faint" />
      </Link>
    </li>
  );
}
