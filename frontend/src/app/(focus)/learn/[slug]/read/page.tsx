import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LessonReader } from "@/components/session/LessonReader";
import { partContents, quizCodeHtml } from "@/lib/lesson-content";
import { serverApi } from "@/lib/server-api";
import type { ConceptDetail } from "@/lib/types";

type Params = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  return { title: (await serverApi<ConceptDetail>(`/learn/concepts/${slug}`)).title };
}

export default async function ReadPage({ params }: Params) {
  const { slug } = await params;
  const c = await serverApi<ConceptDetail>(`/learn/concepts/${slug}`);
  if (!c.published) redirect(`/learn/${slug}`);
  const parts = partContents(c);
  // A finished lesson is re-read from the start; an unfinished one continues where you stopped.
  const startAt = c.progress.status === "COMPLETED" ? 0 : Math.min(c.progress.partsRead, parts.length);
  return (
    <LessonReader
      slug={c.slug}
      title={c.title}
      subject={c.subject.slug}
      parts={parts}
      startAt={startAt}
      questionCount={c.questionCount}
      lastQuiz={c.lastQuiz}
      codeHtml={await quizCodeHtml(c)}
    />
  );
}
