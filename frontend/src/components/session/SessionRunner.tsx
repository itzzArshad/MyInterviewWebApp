"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, Loader2 } from "lucide-react";
import { api } from "@/lib/api";
import { DEFAULT_GOAL, nextMilestone, trainedThisWeek } from "@/lib/session";
import type { InterviewQuestion, PracticeResult, TodayView } from "@/lib/types";
import { Quiz } from "@/components/learn/Quiz";
import { ReviewSession } from "@/components/revision/ReviewSession";
import { QuestionRunner } from "@/components/interview/QuestionRunner";
import { NoteDock } from "@/components/notes/NoteDock";
import { Drill } from "./Drill";
import { FocusHeader } from "./FocusHeader";
import { Break, FocusTimer } from "./FocusTimer";
import { LaterButton, LaterCard } from "./Later";
import { PartStep, type PartContent } from "./PartStep";
import { WeekStrip } from "./WeekStrip";

export type SessionStep =
  | { kind: "cards"; limit: number }
  | { kind: "part"; slug: string; lessonTitle: string; subject: string; part: PartContent }
  | { kind: "quiz"; slug: string; lessonTitle: string; questionCount: number; lastQuiz: { score: number; total: number } | null; codeHtml: Record<number, string> }
  | { kind: "drill"; drill: NonNullable<TodayView["drill"]> }
  | { kind: "explain"; question: InterviewQuestion };

/** Walks through today's session one screen at a time, so there is never a decision about what to do next. */
export function SessionRunner({ steps: planned, minutes }: { steps: SessionStep[]; minutes: number }) {
  // Fixed for the whole session: a server refresh (after a quiz, say) must not move the steps around.
  const [steps] = useState(planned);
  const [i, setI] = useState(0);
  const step = steps[i];
  const next = () => {
    setI((n) => n + 1);
    window.scrollTo(0, 0);
  };

  const lesson = steps.find((s) => s.kind === "part");
  const content = (
      <main className="safe-bottom mx-auto max-w-3xl px-5 pt-6 pb-24 md:px-8 md:pt-12">
        {!step && <Finished />}
        {step?.kind === "cards" && (
          <>
            <StepTitle title="Warm up" text="Recall each answer before you reveal it. Getting one wrong is useful: it comes back tomorrow." />
            <ReviewSession limit={step.limit} onDone={next} />
          </>
        )}
        {step?.kind === "part" && <PartStep key={step.part.number} slug={step.slug} part={step.part} onDone={next} />}
        {step?.kind === "quiz" && (
          <>
            <StepTitle title={`Quiz: ${step.lessonTitle}`} text="You have read the whole lesson. This closes it, and every question becomes a revision card." />
            <Quiz conceptSlug={step.slug} questionCount={step.questionCount} lastQuiz={step.lastQuiz} codeHtml={step.codeHtml} completeLesson onContinue={next} />
          </>
        )}
        {step?.kind === "drill" && (
          <>
            <StepTitle title="Think like a developer" text="Reason it through before you choose. What does the code actually do?" />
            <Drill drill={step.drill} onDone={next} />
          </>
        )}
        {step?.kind === "explain" && (
          <>
            <StepTitle title="Explain it out loud" text="One interview question. Speak first, then compare with the model answer." />
            <QuestionRunner
              question={step.question}
              submit={(p) => api<PracticeResult>("/interview/practice", { method: "POST", body: JSON.stringify({ key: step.question.key, ...p }) })}
              onNext={next}
              nextLabel="Continue"
            />
          </>
        )}
      </main>
  );

  return (
    <div>
      <FocusHeader exitHref="/today" done={i} total={steps.length} label={step?.kind === "part" ? step.lessonTitle : step ? `${i + 1} of ${steps.length}` : "Done"}>
        {step ? <><FocusTimer minutes={minutes} /><LaterButton /></> : undefined}
      </FocusHeader>
      {lesson ? (
        <NoteDock topic={{ slug: lesson.slug, title: lesson.lessonTitle, subject: lesson.subject }} active={step?.kind === "part"} below="3.5rem">{content}</NoteDock>
      ) : content}
    </div>
  );
}

function StepTitle({ title, text }: { title: string; text: string }) {
  return (
    <div className="mb-6">
      <h1 className="title">{title}</h1>
      <p className="mt-1 max-w-prose text-fg-muted">{text}</p>
    </div>
  );
}

function Finished() {
  const [today, setToday] = useState<TodayView | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    api<TodayView>("/today").then(setToday).catch((e: Error) => setError(e.message));
  }, []);

  if (error) {
    return (
      <div className="card p-6">
        <p className="font-semibold">Session finished, but your streak could not be loaded.</p>
        <p className="mt-1 text-sm text-fg-muted">{error}</p>
        <Link href="/today" className="btn-primary mt-5">Back to Today</Link>
      </div>
    );
  }
  if (!today) return <Loader2 className="mx-auto mt-24 size-6 animate-spin text-fg-muted" />;

  const goal = nextMilestone(today.streak);
  const week = trainedThisWeek(today);
  const promised = today.weeklyGoal ?? DEFAULT_GOAL;
  return (
    <div className="mx-auto max-w-md pt-6">
      <h1 className="title">
        {!today.completed ? "Good work" : week.done >= promised ? "Promise kept this week" : `Day ${week.done} of ${promised} this week`}
      </h1>
      <p className="mt-2 text-fg-muted">
        {!today.completed
          ? "Do one more activity and today counts toward your streak."
          : today.fullSession
            ? "Full session: you revised, learned, solved and explained. You are done for today."
            : `Today counts: ${today.streak} day${today.streak === 1 ? "" : "s"} in a row, ${goal - today.streak} more to reach ${goal}.`}
      </p>
      <div className="mt-7"><WeekStrip week={today.week} /></div>
      <div className="mt-7 grid gap-3"><Break /><LaterCard /></div>
      {today.learn && (
        <p className="mt-6 text-sm text-fg-muted">
          Next up: <strong className="text-fg">{today.learn.title}</strong>
        </p>
      )}
      <div className="mt-6 grid gap-3">
        <Link href="/today" className="btn-primary">Done for now</Link>
        {/* A full page load, so the next session is planned from what you just did. */}
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
        <a href="/train?len=5" className="btn-secondary">Keep going, 5 more minutes <ArrowRight className="size-4" /></a>
      </div>
    </div>
  );
}
