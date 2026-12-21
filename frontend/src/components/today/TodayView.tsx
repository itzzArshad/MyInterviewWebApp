"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import clsx from "clsx";
import { ArrowRight, BookOpen, Brain, Check, Loader2, Mic, RotateCcw } from "lucide-react";
import { api } from "@/lib/api";
import { isEmptyPlan, LENGTHS, nextMilestone, parseLength, planSession, type SessionLength } from "@/lib/session";
import type { PathNode, ProgressStatus, TodayStep, TodayView as Today } from "@/lib/types";
import { Cover } from "@/components/book/Cover";
import { Pattern } from "@/components/book/Pattern";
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
  const [paths, setPaths] = useState<PathNode[]>([]);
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
    api<PathNode[]>("/learn/tree").then(setPaths).catch(() => {}); // only the covers need it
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
      <div className="card mx-auto mt-10 max-w-lg p-6">
        <p className="font-semibold">Today could not be loaded</p>
        <p className="mt-1 text-sm text-fg-muted">{error}</p>
        <button onClick={load} className="btn-primary mt-4">Try again</button>
      </div>
    );
  }
  if (!data) return <div className="flex justify-center py-24 text-fg-muted"><Loader2 className="size-6 animate-spin" /></div>;

  const topics = topicList(paths);
  const at = topics.findIndex((t) => t.slug === data.learn?.slug);
  const book = at >= 0 ? topics[at] : undefined;
  const upNext = topics.slice(at + 1).filter((t) => t.progress !== "COMPLETED").slice(0, 6);

  return (
    <div data-subject={book?.subject ?? "java"}>
      <StartSpread data={data} len={len} onLen={choose} book={book} />

      <div className="mx-auto max-w-6xl px-5 md:px-8">
        <div className="mt-12 grid gap-12 md:grid-cols-2 md:gap-16">
          <Streak data={data} />
          <section className="min-w-0">
            <h2 className="text-3xl">{data.fullSession ? "All four done today" : "Today\u2019s list"}</h2>
            <p className="mt-1.5 text-fg-muted">Any one of these makes the day count.</p>
            <ul className="mt-5 border-b border-border">
              {data.steps.map((s) => <StepRow key={s.key} step={s} data={data} />)}
            </ul>
          </section>
        </div>

        {data.readyLessons <= 2 && data.toPrepare && (
          <section className="mt-16 border-t-4 border-fg pt-5">
            <h2 className="text-3xl">Add your next lesson: {data.toPrepare.title}</h2>
            <p className="mt-2 max-w-prose text-fg-muted">
              {data.readyLessons === 0 ? "You have read everything on your shelf." : `Only ${data.readyLessons} ${data.readyLessons === 1 ? "lesson is" : "lessons are"} left to read.`}{" "}
              Copy the prompt, send it to ChatGPT or Claude, then paste the block it answers with.
            </p>
            <div className="mt-5 flex flex-wrap items-start gap-3">
              <CopyPromptButton slug={data.toPrepare.slug} primary />
              <Link href={`/learn/${data.toPrepare.slug}/edit`} className="btn-secondary">Paste the answer</Link>
            </div>
          </section>
        )}

        {upNext.length > 0 && (
          <section className="mt-16">
            <h2 className="mb-5 text-3xl">Next on the shelf</h2>
            <ul className="grid grid-cols-3 gap-3 md:grid-cols-6 md:gap-4">
              {upNext.map((t) => (
                <li key={t.slug}>
                  <Link href={`/learn/${t.slug}`} className="block transition-transform duration-150 hover:-translate-y-1.5">
                    <Cover subject={t.subject} chapter={t.chapter} slug={t.slug} title={t.title} label={t.label} written={t.published} reading={t.progress === "IN_PROGRESS"} />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        <div className="mt-16"><ReminderCard /></div>
      </div>
    </div>
  );
}

interface Topic {
  slug: string;
  title: string;
  subject: string;
  chapter: string;
  label: string;
  published: boolean;
  progress: ProgressStatus;
}

/** The whole course in order. */
function topicList(paths: PathNode[]): Topic[] {
  return paths.flatMap((p) => p.subjects.flatMap((s) => s.chapters.flatMap((c, ci) => c.concepts.map((n, i) => ({
    slug: n.slug, title: n.title, subject: s.slug, chapter: c.slug, label: `${ci + 1}.${i + 1}`, published: n.published, progress: n.progress,
  })))));
}

/** Today's book, open: the cover on one side, the button that starts reading on the other. */
function StartSpread({ data, len, onLen, book }: { data: Today; len: SessionLength; onLen: (l: SessionLength) => void; book?: Topic }) {
  const plan = planSession(data, len);
  const contents = [
    plan.cards > 0 && `${plan.cards} revision card${plan.cards === 1 ? "" : "s"}`,
    plan.parts > 0 && data.learn && (plan.parts === 1 ? "one short part of this lesson" : `up to ${plan.parts} short parts of this lesson`),
    plan.drill && "one problem to solve",
    plan.explain && "one answer out loud",
  ].filter(Boolean) as string[];

  return (
    <section className="bg-book text-book-ink">
      <div className="mx-auto grid max-w-6xl md:grid-cols-[1.15fr_1fr]">
        <div className="flex flex-col px-5 py-8 md:min-h-[33rem] md:px-8 md:py-12">
          <p className="font-semibold">
            {new Date(data.date + "T00:00").toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" })}
          </p>
          <h1 className="title mt-4">{data.learn ? data.learn.title : data.completed ? "Done for today" : greeting()}</h1>
          <p className="mt-4 max-w-md text-lg">
            {data.completed && "Today already counts. "}
            {isEmptyPlan(plan) ? "Nothing is left to train on right now." : `${data.completed ? "Next" : "You will do"}: ${contents.join(", then ")}.`}
          </p>

          <div className="mt-auto pt-8">
            <div role="radiogroup" aria-label="Session length" className="flex gap-6">
              {LENGTHS.map((l) => (
                <button
                  key={l}
                  role="radio"
                  aria-checked={len === l}
                  onClick={() => onLen(l)}
                  className={clsx("border-b-4 pt-2 pb-1 text-lg font-bold transition-opacity", len === l ? "border-current" : "border-transparent opacity-80 hover:opacity-100")}
                >
                  {l} min
                </button>
              ))}
            </div>
            <Link href={`/train?len=${len}`} className="mt-5 flex min-h-16 w-full max-w-sm items-center justify-between gap-3 rounded-lg bg-book-ink px-6 text-xl font-extrabold text-book transition-opacity hover:opacity-90">
              {data.completed ? "Keep going" : "Start"} <ArrowRight className="size-6" strokeWidth={2.75} />
            </Link>
          </div>
        </div>
        <Pattern seed={book?.slug ?? data.date} family={book?.chapter ?? "today"} cols={4} rows={5} className="hidden size-full md:block" />
        <Pattern seed={book?.slug ?? data.date} family={book?.chapter ?? "today"} cols={6} rows={1} className="row-start-1 block w-full md:hidden" />
      </div>
    </section>
  );
}

function Streak({ data }: { data: Today }) {
  const goal = nextMilestone(data.streak);
  return (
    <section className="min-w-0">
      <h2 className="text-3xl">{data.streak > 0 ? `${data.streak} day${data.streak === 1 ? "" : "s"} in a row` : "Lay the first tile"}</h2>
      <p className="mt-1.5 mb-5 text-fg-muted">
        {data.streak > 0 ? `${goal - data.streak} more to reach ${goal}. ` : "Every day you train fills one in. "}
        {data.restDayLeft ? "You can miss one day without losing your place." : "Your rest day is used, so don\u2019t skip the next one."}
      </p>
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
    <li className="border-t border-border">
      <Link href={href} className="group flex items-center gap-4 py-3.5">
        <span className={clsx("flex size-10 shrink-0 items-center justify-center", step.done ? "bg-book text-book-ink" : "bg-bg-hover text-fg")}>
          {step.done ? <Check className="size-5" strokeWidth={3} /> : <Icon className="size-5" />}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-lg leading-tight font-bold underline-offset-4 group-hover:underline">{step.title}{step.done && <span className="sr-only"> (done)</span>}</span>
          <span className="block truncate text-fg-muted">{step.detail}</span>
        </span>
      </Link>
    </li>
  );
}
