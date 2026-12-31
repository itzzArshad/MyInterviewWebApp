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
  // Lands on this topic's own row. Chapters without lessons are folded, so there it lands on the chapter.
  const backToTopics = `/learn?subject=${c.subject.slug}#${c.published ? `topic-${c.slug}` : c.chapter.slug}`;

  return (
    <NoteDock topic={{ slug: c.slug, title: c.title, subject: c.subject.slug }} below="0px" showsNote>
      <div>
        <header className="mx-auto max-w-6xl px-4 pt-4 md:px-8 md:pt-8">
          <div>
            <div className="border-b border-border pt-2 pb-8 md:pt-6">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                <Link href={backToTopics} className="btn-secondary btn-sm"><ArrowLeft className="size-4" /> All topics</Link>
                <span className="text-sm text-fg-muted">{c.subject.title}, {c.chapter.title}</span>
              </div>
              <h1 className="title mt-4">{c.title}</h1>
              {c.published && c.summary && <p className="mt-3 max-w-2xl leading-relaxed text-fg-muted">{c.summary}</p>}
              {c.published && (
                <p className="mt-3 text-sm text-fg-muted">
                  {LEVEL[c.difficulty]}, {c.minutes} min{c.questionCount > 0 && `, ${c.questionCount} quiz questions`}
                </p>
              )}
              {c.published && <ReadInParts c={c} />}
            </div>
          </div>
        </header>

        <div className="mx-auto flex max-w-6xl gap-12 px-4 py-8 md:px-8">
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
                  <section id="quiz" className="mt-14 scroll-mt-20">
                    <h2 className="text-2xl">Quiz</h2>
                    <div className="mt-4">
                      <Quiz conceptSlug={c.slug} questionCount={c.questionCount} lastQuiz={c.lastQuiz} codeHtml={codeHtml} />
                    </div>
                  </section>
                )}
              </>
            ) : (
              <div>
                <h2 className="text-2xl">Add this lesson</h2>
                <ol className="mt-5 max-w-prose list-decimal space-y-2 pl-6 marker:font-semibold">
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
                <div className="card p-6 md:p-8">
                  <h2 className="text-xl">What did you understand?</h2>
                  <p className="mt-2 max-w-prose text-fg-muted">Write it in your own words while it is fresh. It is what you will read before an interview.</p>
                  <OpenNoteButton label="Write my note" className="mt-5" />
                </div>
              ) : (
                notes.map((n) => (
                  <div key={n.id} className="mb-6 card p-6 md:p-8">
                    <div className="mb-7 flex items-start justify-between gap-4">
                      <h2 className="text-xl">{n.title === c.title ? "My note" : n.title}</h2>
                      <Link href={`/notes/${n.id}`} className="shrink-0 py-1 text-sm font-medium underline underline-offset-4">Open</Link>
                    </div>
                    <NotePage body={n.bodyMd} summary={n.summary} />
                  </div>
                ))
              )}
            </section>

            <nav aria-label="Lesson navigation" className="mt-10 grid gap-3 sm:grid-cols-2">
              {c.prev ? (
                <Link href={`/learn/${c.prev.slug}`} className="card group p-4 hover:bg-bg-hover">
                  <span className="flex items-center gap-1.5 text-sm text-fg-muted"><ArrowLeft className="size-4" /> Before this</span>
                  <span className="mt-1 block font-semibold">{c.prev.title}</span>
                </Link>
              ) : <span />}
              {c.next && (
                <Link href={`/learn/${c.next.slug}`} className="card group p-4 hover:bg-bg-hover sm:text-right">
                  <span className="flex items-center gap-1.5 text-sm text-fg-muted sm:justify-end">After this <ArrowRight className="size-4" /></span>
                  <span className="mt-1 block font-semibold">{c.next.title}</span>
                </Link>
              )}
            </nav>
            <Link href={backToTopics} className="btn-secondary btn-sm mt-6"><ArrowLeft className="size-4" /> All topics</Link>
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
    <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-3">
      <Link href={`/learn/${c.slug}/read`} className="btn-primary">
        <BookOpen className="size-5" /> {finished ? "Read it again" : read === 0 ? "Start reading" : next ? "Continue reading" : "Take the quiz"}
      </Link>
      <span className="text-sm text-fg-muted">{finished || read === 0 ? `${parts.length} short parts` : next ? `Part ${read + 1} of ${parts.length}: ${next.title}` : "All parts read"}</span>
    </div>
  );
}
