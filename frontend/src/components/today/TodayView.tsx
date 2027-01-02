"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import clsx from "clsx";
import { BookOpen, ChevronRight, CircleCheck, Lightbulb, Loader2, Mic, Plus, RefreshCw } from "lucide-react";
import { api } from "@/lib/api";
import { isEmptyPlan, LENGTHS, parseLength, planSession, type SessionLength } from "@/lib/session";
import { lessonParts } from "@/lib/parts";
import type { ConceptDetail, TodayStep, TodayView as Today } from "@/lib/types";
import { LaterCard } from "@/components/session/Later";
import { shareToday, WeekLine } from "./WeekLine";

const ICONS = {
  revise: { icon: RefreshCw, colour: "bg-(--tile-revise)" },
  learn: { icon: BookOpen, colour: "bg-(--tile-learn)" },
  think: { icon: Lightbulb, colour: "bg-(--tile-think)" },
  explain: { icon: Mic, colour: "bg-(--tile-explain)" },
} as const;
/** What Today showed last, so coming back to it is instant. Refreshed in the background. */
let lastToday: Today | null = null;
const LENGTH_KEY = "academy.sessionLength";

/** Home: one button that starts today's training, and proof that the days add up. */
export function TodayView() {
  const [data, setData] = useState<Today | null>(lastToday);
  const [error, setError] = useState<string | null>(null);
  const [len, setLen] = useState<SessionLength>(5);

  const load = useCallback(() => {
    api<Today>("/today")
      .then((d) => {
        // During a deploy the site can be newer than the server for a few minutes.
        if (!d.week) throw new Error("The server is still updating. Try again in a few minutes.");
        lastToday = d;
        setData(d);
        shareToday(d);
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
      <div className="card mx-auto mt-10 max-w-lg p-6">
        <p className="font-semibold">Today could not be loaded</p>
        <p className="mt-1 text-sm text-fg-muted">{error}</p>
        <button onClick={load} className="btn-primary mt-4">Try again</button>
      </div>
    );
  }
  if (!data) return <div className="flex justify-center py-24 text-fg-muted"><Loader2 className="size-6 animate-spin" /></div>;

  const rest = data.steps.filter((s) => s.key !== "learn");
  return (
    <div className="skyline mx-auto max-w-3xl px-4 py-5 md:px-6 md:py-14">
      <h1 className="title">Today</h1>
      <p className="mt-1 text-fg-muted">{new Date(data.date + "T00:00").toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" })}</p>

      <ContinueCard data={data} len={len} onLen={choose} />

      <h2 className="mt-8 mb-2.5 text-[0.8125rem] font-medium tracking-normal text-fg-muted">{data.fullSession ? "All done today" : "Also today"}</h2>
      <ul className="card overflow-hidden">
        {rest.map((s) => <StepRow key={s.key} step={s} data={data} />)}
        {data.readyLessons <= 2 && data.toPrepare && (
          <Row href={`/learn/${data.toPrepare.slug}`} icon={<Plus className="size-[1.125rem]" />} colour="bg-(--tile-plain)" title="Add your next lesson" detail={data.toPrepare.title} />
        )}
      </ul>

      <WeekLine today={data} className="mt-8 md:hidden" />
      <div className="mt-8"><LaterCard /></div>
    </div>
  );
}

/** The lesson you are in, and one button that goes on with it. */
function ContinueCard({ data, len, onLen }: { data: Today; len: SessionLength; onLen: (l: SessionLength) => void }) {
  const plan = planSession(data, len);
  const place = useLessonPlace(data.learn?.slug);
  const contents = [
    plan.cards > 0 && `${plan.cards} revision card${plan.cards === 1 ? "" : "s"}`,
    plan.parts > 0 && data.learn && (plan.parts === 1 ? "one short part" : `up to ${plan.parts} short parts`),
    plan.drill && "one problem",
    plan.explain && "one answer out loud",
  ].filter(Boolean).join(", ");

  return (
    <section className="card mt-7 p-5 md:p-6">
      <div className="items-center gap-5 sm:flex">
        <div className="min-w-0 flex-1">
          <p className="text-sm text-fg-muted">{data.learn ? data.learn.subjectTitle : "No lesson waiting"}</p>
          <h2 className="mt-0.5 text-[1.3125rem]">{data.learn ? data.learn.title : "Keep what you know fresh"}</h2>
          {place && <p className="mt-1 text-sm text-fg-muted">{place.read < place.total ? `Part ${place.read + 1} of ${place.total}, about ${place.minutes} min` : "All parts read, the quiz is left"}</p>}
        </div>
        {isEmptyPlan(plan) ? null : (
          <Link href={`/train?len=${len}`} className="btn-primary px-5 max-sm:mt-4 max-sm:min-h-12 max-sm:w-full">{data.learn?.started || data.completed ? "Continue" : "Start"}</Link>
        )}
      </div>
      <div aria-hidden className="mt-5 h-[3px] overflow-hidden rounded-full bg-track">
        <div className="h-full rounded-full bg-accent-strong" style={{ width: place ? `${(place.read / place.total) * 100}%` : 0 }} />
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-[0.8125rem] text-fg-muted">
        <span>{isEmptyPlan(plan) ? "Nothing is left to train on right now." : `This session: ${contents}`}</span>
        <div role="radiogroup" aria-label="Session length" className="-mx-1 flex">
          {LENGTHS.map((l) => (
            <button key={l} role="radio" aria-checked={len === l} onClick={() => onLen(l)}
              className={clsx("min-h-9 rounded-lg px-2.5", len === l ? "bg-bg-hover font-medium text-fg" : "hover:text-fg")}>
              {l} min
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}

/** Where you stopped in the lesson. The page works without it. */
function useLessonPlace(slug?: string) {
  const [place, setPlace] = useState<{ read: number; total: number; minutes: number } | null>(null);
  useEffect(() => {
    if (!slug) return setPlace(null);
    let current = true;
    api<ConceptDetail>(`/learn/concepts/${slug}`)
      .then((c) => {
        const parts = lessonParts(c.bodyMd ?? "");
        const read = Math.min(c.progress.partsRead, parts.length);
        if (current) setPlace(parts.length ? { read, total: parts.length, minutes: parts[read]?.minutes ?? 0 } : null);
      })
      .catch(() => {});
    return () => { current = false; };
  }, [slug]);
  return place;
}

function StepRow({ step, data }: { step: TodayStep; data: Today }) {
  const { icon: Icon, colour } = ICONS[step.key];
  const href = {
    revise: "/revision",
    learn: "/learn",
    think: "/train?only=drill",
    explain: data.explainKey ? `/interview/explain?key=${data.explainKey}` : "/interview",
  }[step.key];
  const title = { revise: "Revise", learn: "Learn", think: "Solve a problem", explain: "Explain out loud" }[step.key];
  return <Row href={href} icon={<Icon className="size-[1.125rem]" />} colour={colour} title={title} detail={step.detail} done={step.done} />;
}

function Row({ href, icon, colour, title, detail, done }: { href: string; icon: React.ReactNode; colour: string; title: string; detail: string; done?: boolean }) {
  return (
    <li className="group/row">
      <Link href={href} className="flex items-center gap-3.5 pl-4 hover:bg-bg-hover">
        <span className={clsx("flex size-8 shrink-0 items-center justify-center rounded-lg text-(--tile-ink)", colour)}>{icon}</span>
        <span className="flex min-h-15 min-w-0 flex-1 items-center gap-3 border-b border-border pr-4 group-last/row:border-b-0">
          <span className="shrink-0">{title}</span>
          <span className={clsx("min-w-0 flex-1 truncate text-right text-sm text-fg-muted", done && "max-sm:invisible")}>{detail}</span>
          {done ? <CircleCheck className="size-[1.125rem] shrink-0 text-success" aria-label="Done" /> : <ChevronRight className="size-4 shrink-0 text-fg-faint" />}
        </span>
      </Link>
    </li>
  );
}
