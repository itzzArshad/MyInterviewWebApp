import Link from "next/link";
import type { Metadata } from "next";
import { Mic } from "lucide-react";
import { serverApi } from "@/lib/server-api";
import type { BankItem, InterviewHub } from "@/lib/types";
import { ProgressBar, MasteryPill } from "@/components/learn/badges";
import { StartMockButton } from "@/components/interview/StartMockButton";

export const metadata: Metadata = { title: "Interview" };

export default async function InterviewPage() {
  const [hub, bank] = await Promise.all([serverApi<InterviewHub>("/interview/hub"), serverApi<BankItem[]>("/interview/bank")]);
  const bySubject = new Map<string, BankItem[]>();
  bank.forEach((b) => bySubject.set(b.subjectTitle, [...(bySubject.get(b.subjectTitle) ?? []), b]));

  return (
    <div className="mx-auto max-w-6xl px-5 py-8 md:px-8 md:py-14">
      <h1 className="title">Interview</h1>
      <p className="mt-3 max-w-prose text-lg text-fg-muted">Say it out loud until it sounds like you have done it in production.</p>

      <div className="mt-8 grid gap-4 md:grid-cols-2">
        <Link href="/interview/explain" data-subject="backend" className="group flex min-h-64 flex-col bg-book p-6 text-book-ink md:p-8">
          <h2 className="text-4xl">Explain one answer</h2>
          <p className="mt-3 max-w-sm">Answer out loud, compare with the model answer, and tick the points you covered.</p>
          <span className="mt-auto flex items-center gap-2 pt-6 text-lg font-bold underline-offset-4 group-hover:underline"><Mic className="size-5" /> Start talking</span>
        </Link>
        <div data-subject="system-design" className="flex min-h-64 flex-col bg-book p-6 text-book-ink md:p-8">
          <h2 className="text-4xl">Mock interview</h2>
          <p className="mt-3 max-w-sm">About six timed questions across Java, Spring, backend, debugging and design, then a report card.</p>
          <div className="mt-auto pt-6"><StartMockButton disabled={hub.bankSize === 0} /></div>
        </div>
      </div>

      {/* Readiness */}
      <section className="mt-16">
        <div className="flex items-baseline justify-between">
          <h2 className="text-3xl">Readiness</h2>
          <span className="text-5xl font-extrabold tracking-tighter tabular-nums">{hub.readiness.overallPct}%</span>
        </div>
        <p className="mt-1.5 text-fg-muted">40% lessons finished, 30% recall from revision, 30% how well you explained in the last 60 days.</p>
        <ul className="mt-6 grid gap-x-12 gap-y-7 md:grid-cols-2">
          {hub.readiness.areas.map((a) => (
            <li key={a.subjectSlug} data-subject={a.subjectSlug}>
              <div className="flex items-baseline justify-between text-lg">
                <span className="font-bold">{a.subjectTitle}</span>
                <span className="font-semibold tabular-nums">{a.readinessPct}%</span>
              </div>
              <ProgressBar value={a.readinessPct} className="mt-1.5" />
              <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-0.5 text-sm text-fg-muted">
                <span>Lessons {a.completed}/{a.total} ({a.coveragePct}%)</span>
                <span>Recall {a.retentionPct}%</span>
                <span>Delivery {a.deliveryPct}%</span>
                <span className="basis-full text-fg">{a.advice}</span>
              </div>
            </li>
          ))}
        </ul>
      </section>

      {/* Recent mocks */}
      {hub.recentMocks.length > 0 && (
        <section className="mt-16">
          <h2 className="mb-4 text-3xl">Recent mock interviews</h2>
          <ul className="card divide-y divide-border overflow-hidden">
            {hub.recentMocks.map((m) => (
              <li key={m.id}>
                <Link href={`/interview/mock/${m.id}`} className="flex items-center justify-between px-4 py-3 hover:bg-bg-subtle">
                  <span>{new Date(m.finishedAt).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })}</span>
                  <span className="text-fg-muted">{m.questions} questions · <strong className="text-fg">{m.scorePct ?? 0}%</strong></span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Bank */}
      <section className="mt-16">
        <h2 className="text-3xl">{hub.bankSize} questions you could be asked</h2>
        <p className="mt-1.5 mb-6 text-fg-muted">They come from the interview section of your lessons.</p>
        {bank.length === 0 && <p className="text-sm text-fg-faint">Empty — write a lesson first.</p>}
        <div className="space-y-6">
          {[...bySubject.entries()].map(([subject, items]) => (
            <div key={subject}>
              <h3 className="mb-2 font-bold">{subject}</h3>
              <ul className="card divide-y divide-border overflow-hidden">
                {items.map((b) => (
                  <li key={b.key}>
                    <Link href={`/interview/explain?key=${b.key}`} className="flex items-center gap-3 px-4 py-3 hover:bg-bg-subtle">
                      <span className="min-w-0 flex-1">
                        <span className="line-clamp-2">{b.question.replace(/[*`_]/g, "")}</span>
                        <span className="text-sm text-fg-muted">{b.conceptTitle}</span>
                      </span>
                      {b.due && <span className="rounded bg-warning/15 px-1.5 py-0.5 text-xs font-medium text-warning">Due</span>}
                      {b.bestScore != null ? <MasteryPill value={b.bestScore} /> : <span className="text-xs text-fg-faint">new</span>}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
