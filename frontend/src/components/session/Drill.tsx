"use client";

import { useEffect, useRef, useState } from "react";
import { Loader2 } from "lucide-react";
import { api } from "@/lib/api";
import type { AnswerResult, AttemptView, TodayView } from "@/lib/types";
import { QuestionCard } from "@/components/learn/Quiz";

/** One-question drill as a DRILL quiz attempt (doesn't change lesson mastery; wrong answers go to revision). */
export function Drill({ drill, onDone }: { drill: NonNullable<TodayView["drill"]>; onDone: () => void }) {
  const [attempt, setAttempt] = useState<AttemptView | null>(null);
  const [result, setResult] = useState<AnswerResult | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  const requested = useRef(false);

  useEffect(() => {
    if (requested.current) return;
    requested.current = true;
    api<AttemptView>("/quiz/attempts", {
      method: "POST",
      body: JSON.stringify({ conceptSlug: drill.conceptSlug, questionIds: [drill.questionId], mode: "DRILL" }),
    })
      .then(setAttempt)
      .catch((e: Error) => setError(e.message));
  }, [drill]);

  if (error && !attempt) return <p className="text-sm text-danger">{error}</p>;
  if (!attempt) return <Loader2 className="size-5 animate-spin text-fg-muted" />;

  return (
    <div className="card p-5 md:p-6">
      <p className="mb-3 text-sm text-fg-muted">From: {drill.conceptTitle}</p>
      <QuestionCard
        q={attempt.questions[0]}
        attemptId={attempt.attemptId}
        result={result}
        onAnswered={async (r) => {
          if (result) return;
          setResult(r);
          try {
            await api(`/quiz/attempts/${attempt.attemptId}/finish`, { method: "POST" });
          } catch (e) {
            setError((e as Error).message);
          }
        }}
      />
      {error && <p role="alert" className="mt-3 text-sm text-danger">{error}</p>}
      {result && (
        <button onClick={onDone} className="btn-primary mt-5 w-full sm:w-auto">
          Continue
        </button>
      )}
    </div>
  );
}
