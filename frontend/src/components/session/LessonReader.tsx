"use client";

import { useState } from "react";
import { ArrowLeft } from "lucide-react";
import { Quiz } from "@/components/learn/Quiz";
import { NoteDock } from "@/components/notes/NoteDock";
import { CompleteLesson } from "./CompleteLesson";
import { FocusHeader } from "./FocusHeader";
import { PartStep, type PartContent } from "./PartStep";

interface Props {
  slug: string;
  title: string;
  subject: string;
  parts: PartContent[];
  startAt: number;
  questionCount: number;
  lastQuiz: { score: number; total: number } | null;
  codeHtml: Record<number, string>;
}

/** Reads one lesson part by part from where you stopped, then its quiz. */
export function LessonReader({ slug, title, subject, parts, startAt, questionCount, lastQuiz, codeHtml }: Props) {
  const [i, setI] = useState(startAt);
  const part = parts[i];

  return (
    <div data-subject={subject}>
      <FocusHeader exitHref={`/learn/${slug}`} done={i} total={parts.length} label={part ? title : "Quiz"} />
      <NoteDock topic={{ slug, title, subject }} active={!!part} below="3.5rem">
      <main className="safe-bottom mx-auto max-w-3xl px-5 pt-6 pb-16 md:px-8 md:pt-10">
        {part ? (
          <PartStep key={i} slug={slug} part={part} onDone={() => setI(i + 1)} />
        ) : questionCount > 0 ? (
          <>
            <h1 className="mb-6 text-4xl leading-none md:text-5xl">Quiz: {title}</h1>
            <Quiz conceptSlug={slug} questionCount={questionCount} lastQuiz={lastQuiz} codeHtml={codeHtml} completeLesson />
          </>
        ) : (
          <CompleteLesson slug={slug} title={title} />
        )}
        {i > 0 && (
          <button onClick={() => setI(i - 1)} className="btn-ghost mt-6">
            <ArrowLeft className="size-4" /> Previous part
          </button>
        )}
      </main>
      </NoteDock>
    </div>
  );
}
