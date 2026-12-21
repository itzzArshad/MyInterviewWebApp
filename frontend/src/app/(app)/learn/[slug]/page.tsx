import Link from "next/link";
import type { Metadata } from "next";
import { ArrowLeft, ArrowRight, BookOpen, Pencil, Plus } from "lucide-react";
import { CopyPromptButton } from "@/components/lesson/CopyPromptButton";
import { SyncBadge } from "@/components/lesson/SyncBadge";
import { serverApi } from "@/lib/server-api";
import type { ConceptDetail, NoteDetail, NoteSummary } from "@/lib/types";
import { extractToc } from "@/lib/toc";
import { quizCodeHtml } from "@/lib/lesson-content";
import { lessonParts } from "@/lib/parts";
import { Pattern } from "@/components/book/Pattern";
import { Markdown } from "@/components/markdown/Markdown";
import { LessonActions } from "@/components/learn/LessonActions";
import { Toc } from "@/components/learn/Toc";
import { Quiz } from "@/components/learn/Quiz";
import { NoteDock } from "@/components/notes/NoteDock";
import { NotePage } from "@/components/notes/NotePage";
import { OpenNoteButton } from "@/components/notes/OpenNoteButton";

type Params = { params: Promise<{ slug: string }> };

const LEVEL = { BEGINNER: "Beginner", INTERMEDIATE: "Intermediate", ADVANCED: "Advanced" } as const;

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const c = await serverApi<ConceptDetail>(`/learn/concepts/${slug}`);
  return { title: c.title };
}

export default async function LessonPage({ params }: Params) {
  const { slug } = await params;
  const [c, noteList] = await Promise.all([
    serverApi<ConceptDetail>(`/learn/concepts/${slug}`),
    serverApi<NoteSummary[]>(`/notes?concept=${encodeURIComponent(slug)}`),
  ]);
  const [codeHtml, notes] = await Promise.all([
    quizCodeHtml(c),
    Promise.all(noteList.map((n) => serverApi<NoteDetail>(`/notes/${n.id}`))),
  ]);
  const toc = c.bodyMd ? [...extractToc(c.bodyMd), ...(c.questionCount ? [{ id: "quiz", text: "Quiz" }] : []), { id: "my-note", text: "My note" }] : [];

  return (
    <NoteDock topic={{ slug: c.slug, title: c.title, subject: c.subject.slug }} below="4.0625rem">
      <div data-subject={c.subject.slug}>
        <header className="bg-book text-book-ink">
          <div className="mx-auto grid max-w-6xl md:grid-cols-[1fr_18rem]">
            <div className="px-5 py-8 md:px-8 md:py-12">
              <nav aria-label="Breadcrumb" className="font-semibold">
                <Link href={`/learn?subject=${c.subject.slug}#${c.chapter.slug}`} className="underline-offset-4 hover:underline">{c.subject.title}, {c.chapter.title}</Link>
              </nav>
              <h1 className="title mt-4">{c.title}</h1>
              {c.published && c.summary && <p className="mt-5 max-w-xl text-lg leading-relaxed">{c.summary}</p>}
              {c.published && (
                <p className="mt-4">
                  {LEVEL[c.difficulty]}, {c.minutes} min{c.questionCount > 0 && `, ${c.questionCount} quiz questions`}
                </p>
              )}
              {c.published && <ReadInParts c={c} />}
            </div>
            <Pattern seed={c.slug} family={c.chapter.slug} cols={3} rows={4} className="hidden size-full max-h-[34rem] md:block" />
          </div>
        </header>

        <div className="mx-auto flex max-w-6xl gap-14 px-5 py-8 md:px-8 md:py-10">
          <article className="min-w-0 flex-1 xl:max-w-3xl">
            {c.published ? (
              <>
                <div className="mb-10 flex flex-wrap items-center justify-between gap-3">
                  <LessonActions slug={c.slug} initial={c.progress} />
                  <div className="flex items-center gap-4">
                    <SyncBadge slug={c.slug} sync={c.sync} />
                    <Link href={`/learn/${c.slug}/edit`} className="btn-ghost btn-sm"><Pencil className="size-4" /> Edit</Link>
                  </div>
                </div>

                <Markdown source={c.bodyMd ?? ""} />

                {c.related.length > 0 && (
                  <div className="mt-10 flex flex-wrap gap-2">
                    {c.related.map((r) => (
                      <Link key={r.slug} href={`/learn/${r.slug}`} className="btn-secondary btn-sm">{r.title}</Link>
                    ))}
                  </div>
                )}

                {c.questionCount > 0 && (
                  <section id="quiz" className="mt-16 scroll-mt-20 border-t-4 border-fg pt-4">
                    <h2 className="text-3xl">Quiz</h2>
                    <div className="mt-6">
                      <Quiz conceptSlug={c.slug} questionCount={c.questionCount} lastQuiz={c.lastQuiz} codeHtml={codeHtml} />
                    </div>
                  </section>
                )}
              </>
            ) : (
              <div>
                <h2 className="text-3xl">This lesson is not on your shelf yet</h2>
                <ol className="mt-5 max-w-prose list-decimal space-y-2 pl-6 text-lg marker:font-bold">
                  <li>Copy the prompt and send it to ChatGPT or Claude. It already knows which topics you covered before this one.</li>
                  <li>Press Copy on the block it answers with.</li>
                  <li>Paste it here. The lesson, its quiz and its revision cards are made from it.</li>
                </ol>
                <div className="mt-7 flex flex-wrap items-start gap-3">
                  <CopyPromptButton slug={c.slug} primary />
                  <Link href={`/learn/${c.slug}/edit`} className="btn-secondary"><Plus className="size-4" /> Paste the answer</Link>
                </div>
              </div>
            )}

            <section id="my-note" className="mt-16 scroll-mt-20">
              {notes.length === 0 ? (
                <div className="border-t-8 border-book bg-paper p-6 md:p-8">
                  <h2 className="text-3xl">What did you understand?</h2>
                  <p className="mt-2 max-w-prose text-fg-muted">Write it in your own words while it is fresh. It is what you will read before an interview.</p>
                  <OpenNoteButton label="Write my note" className="mt-5" />
                </div>
              ) : (
                notes.map((n) => (
                  <div key={n.id} className="mb-6 border-t-8 border-book bg-paper p-6 md:p-10">
                    <div className="mb-7 flex items-start justify-between gap-4">
                      <h2 className="text-3xl">{n.title === c.title ? "My note" : n.title}</h2>
                      <Link href={`/notes/${n.id}`} className="shrink-0 py-1 font-semibold underline underline-offset-4">Open</Link>
                    </div>
                    <NotePage body={n.bodyMd} summary={n.summary} />
                  </div>
                ))
              )}
            </section>

            <nav aria-label="Lesson navigation" className="mt-14 grid gap-6 border-t-4 border-fg pt-5 sm:grid-cols-2">
              {c.prev ? (
                <Link href={`/learn/${c.prev.slug}`} className="group">
                  <span className="flex items-center gap-1.5 text-sm text-fg-muted"><ArrowLeft className="size-4" /> Before this</span>
                  <span className="mt-1 block text-xl leading-tight font-bold underline-offset-4 group-hover:underline">{c.prev.title}</span>
                </Link>
              ) : <span />}
              {c.next && (
                <Link href={`/learn/${c.next.slug}`} className="group sm:text-right">
                  <span className="flex items-center gap-1.5 text-sm text-fg-muted sm:justify-end">After this <ArrowRight className="size-4" /></span>
                  <span className="mt-1 block text-xl leading-tight font-bold underline-offset-4 group-hover:underline">{c.next.title}</span>
                </Link>
              )}
            </nav>
          </article>

          {toc.length > 0 && (
            <aside className="hidden w-56 shrink-0 xl:block xl:group-data-[note=open]/dock:hidden">
              <div className="sticky top-24 max-h-[calc(100dvh-7rem)] overflow-y-auto">
                <OpenNoteButton label="Write a note" className="mb-8 w-full" />
                <Toc items={toc} />
              </div>
            </aside>
          )}
        </div>
      </div>
    </NoteDock>
  );
}

/** The easy way in: one short part at a time, continuing where you stopped. */
function ReadInParts({ c }: { c: ConceptDetail }) {
  const parts = lessonParts(c.bodyMd ?? "");
  if (parts.length < 2) return null;
  const finished = c.progress.status === "COMPLETED";
  const read = Math.min(c.progress.partsRead, parts.length);
  const next = parts[read];
  return (
    <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-3">
      <Link href={`/learn/${c.slug}/read`} className="inline-flex min-h-13 items-center gap-2.5 rounded-lg bg-book-ink px-6 text-lg font-bold text-book transition-opacity hover:opacity-90">
        <BookOpen className="size-5" /> {finished ? "Read it again" : read === 0 ? "Start reading" : next ? "Continue reading" : "Take the quiz"}
      </Link>
      <span>{finished || read === 0 ? `${parts.length} short parts` : next ? `Part ${read + 1} of ${parts.length}: ${next.title}` : "All parts read"}</span>
    </div>
  );
}
