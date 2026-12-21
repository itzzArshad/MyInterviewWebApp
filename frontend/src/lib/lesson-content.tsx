import "server-only";
import type { ConceptDetail, QuestionView } from "./types";
import type { PartContent } from "@/components/session/PartStep";
import { Markdown } from "@/components/markdown/Markdown";
import { highlightCode } from "./highlight";
import { lessonParts } from "./parts";
import { serverApi } from "./server-api";

/** Renders lesson parts [from, to) on the server. */
export function partContents(c: ConceptDetail, from = 0, to = Infinity): PartContent[] {
  const parts = lessonParts(c.bodyMd ?? "");
  return parts.slice(from, to).map((p, i) => ({
    number: from + i + 1,
    total: parts.length,
    title: p.title,
    minutes: p.minutes,
    body: <Markdown source={p.markdown} />,
  }));
}

/** Quiz code snippets highlighted on the server, keyed by question id (answers are not part of this payload). */
export async function quizCodeHtml(c: ConceptDetail): Promise<Record<number, string>> {
  if (!c.published || c.questionCount === 0) return {};
  const questions = await serverApi<QuestionView[]>(`/quiz/concepts/${c.slug}/questions`);
  const html: Record<number, string> = {};
  await Promise.all(questions.filter((q) => q.code).map(async (q) => (html[q.id] = await highlightCode(q.code!, "java"))));
  return html;
}
