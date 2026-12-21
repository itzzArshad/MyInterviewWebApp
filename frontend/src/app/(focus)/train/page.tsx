import Link from "next/link";
import type { Metadata } from "next";
import { SessionRunner, type SessionStep } from "@/components/session/SessionRunner";
import { partContents, quizCodeHtml } from "@/lib/lesson-content";
import { serverApi } from "@/lib/server-api";
import { parseLength, planSession } from "@/lib/session";
import type { ConceptDetail, InterviewQuestion, TodayView } from "@/lib/types";

export const metadata: Metadata = { title: "Focus session" };

export default async function TrainPage({ searchParams }: { searchParams: Promise<{ len?: string; only?: string }> }) {
  const { len, only } = await searchParams;
  const today = await serverApi<TodayView>("/today");
  const plan = only === "drill" ? { cards: 0, parts: 0, drill: true, explain: false } : planSession(today, parseLength(len));

  const [lesson, question] = await Promise.all([
    plan.parts > 0 && today.learn ? serverApi<ConceptDetail>(`/learn/concepts/${today.learn.slug}`) : null,
    plan.explain ? serverApi<InterviewQuestion>(`/interview/questions/${today.explainKey}`) : null,
  ]);

  const steps: SessionStep[] = [];
  if (plan.cards > 0) steps.push({ kind: "cards", limit: plan.cards });
  if (lesson) {
    const from = lesson.progress.partsRead;
    const parts = partContents(lesson, from, from + plan.parts);
    parts.forEach((part) => steps.push({ kind: "part", slug: lesson.slug, lessonTitle: lesson.title, subject: lesson.subject.slug, part }));
    // Everything read: the quiz is what closes the lesson.
    if (parts.length === 0) {
      steps.push({
        kind: "quiz",
        slug: lesson.slug,
        lessonTitle: lesson.title,
        questionCount: lesson.questionCount,
        lastQuiz: lesson.lastQuiz,
        codeHtml: await quizCodeHtml(lesson),
      });
    }
  }
  if (plan.drill && today.drill) steps.push({ kind: "drill", drill: today.drill });
  if (question) steps.push({ kind: "explain", question });

  if (steps.length === 0) {
    return (
      <main className="mx-auto max-w-md px-5 py-24 text-center">
        <h1 className="title">Nothing left to train on today</h1>
        <p className="mt-2 text-fg-muted">You have finished every lesson and no cards are due. Add the next lesson to keep going.</p>
        <div className="mt-6 grid gap-3">
          {today.toPrepare && <Link href={`/learn/${today.toPrepare.slug}`} className="btn-primary">Add: {today.toPrepare.title}</Link>}
          <Link href="/today" className="btn-secondary">Back to Today</Link>
        </div>
      </main>
    );
  }
  return <SessionRunner steps={steps} minutes={only === "drill" ? 5 : parseLength(len)} />;
}
