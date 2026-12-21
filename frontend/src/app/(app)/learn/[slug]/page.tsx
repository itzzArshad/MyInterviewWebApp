import Link from "next/link";
import type { Metadata } from "next";
import { ArrowLeft, ArrowRight, BookOpen, Clock, NotebookPen, PenLine, Pencil, Plus } from "lucide-react";
import { CopyPromptButton } from "@/components/lesson/CopyPromptButton";
import { SyncBadge } from "@/components/lesson/SyncBadge";
import { serverApi } from "@/lib/server-api";
import type { ConceptDetail, NoteSummary } from "@/lib/types";
import { extractToc } from "@/lib/toc";
import { quizCodeHtml } from "@/lib/lesson-content";
import { lessonParts } from "@/lib/parts";
import { Markdown } from "@/components/markdown/Markdown";
import { DifficultyBadge } from "@/components/learn/badges";
import { LessonActions } from "@/components/learn/LessonActions";
import { Toc } from "@/components/learn/Toc";
import { Quiz } from "@/components/learn/Quiz";

type Params = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const c = await serverApi<ConceptDetail>(`/learn/concepts/${slug}`);
  return { title: c.title };
}

export default async function LessonPage({ params }: Params) {
  const { slug } = await params;
  const [c, myNotes] = await Promise.all([
    serverApi<ConceptDetail>(`/learn/concepts/${slug}`),
    serverApi<NoteSummary[]>(`/notes?concept=${encodeURIComponent(slug)}`),
  ]);

  const codeHtml = await quizCodeHtml(c);
  const toc = c.bodyMd ? [...extractToc(c.bodyMd), ...(c.questionCount ? [{ id: "quiz", text: "14. Quiz" }] : [])] : [];

  return (
    <div className="mx-auto flex max-w-6xl gap-12 px-5 py-8 md:px-12 md:py-12">
      <article className="min-w-0 flex-1 xl:max-w-3xl">
        {/* Breadcrumb */}
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1 text-sm text-fg-faint">
          <Link href="/learn" className="hover:text-fg">Learn</Link>
          <span>/</span>
          <Link href={`/learn?subject=${c.subject.slug}`} className="hover:text-fg">{c.subject.title}</Link>
          <span>/</span>
          <span className="truncate">{c.chapter.title}</span>
        </nav>

        <h1 className="mt-4 text-3xl leading-tight font-bold tracking-tight md:text-4xl">{c.title}</h1>

        {c.published ? (
          <>
            <div className="mt-3 flex flex-wrap items-center gap-3 text-sm text-fg-muted">
              <DifficultyBadge value={c.difficulty} />
              <span className="inline-flex items-center gap-1"><Clock className="size-3.5" />{c.minutes} min</span>
              {c.questionCount > 0 && <span>{c.questionCount} quiz questions</span>}
            </div>
            {c.summary && <p className="mt-4 text-lg leading-relaxed text-fg-muted">{c.summary}</p>}
            <ReadInParts c={c} />
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
              <LessonActions slug={c.slug} initial={c.progress} />
              <div className="flex items-center gap-3">
                <SyncBadge slug={c.slug} sync={c.sync} />
                <Link
                  href={`/learn/${c.slug}/edit`}
                  className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm text-fg-muted hover:bg-bg-hover hover:text-fg"
                >
                  <Pencil className="size-4" /> Edit
                </Link>
              </div>
            </div>

            <div className="mt-6">
              <Markdown source={c.bodyMd ?? ""} />
            </div>

            {c.related.length > 0 && (
              <div className="mt-8 flex flex-wrap gap-2">
                {c.related.map((r) => (
                  <Link
                    key={r.slug}
                    href={`/learn/${r.slug}`}
                    className="rounded-lg border border-border px-2.5 py-1 text-sm text-fg-muted transition hover:bg-bg-hover hover:text-fg"
                  >
                    {r.title}
                    {!r.published && <span className="ml-1.5 text-[11px] text-fg-faint">planned</span>}
                  </Link>
                ))}
              </div>
            )}

            {c.questionCount > 0 && (
              <section id="quiz" className="mt-14 scroll-mt-16">
                <h2 className="border-b border-border pb-2 text-2xl font-semibold tracking-tight">14. Quiz</h2>
                <div className="mt-6">
                  <Quiz conceptSlug={c.slug} questionCount={c.questionCount} lastQuiz={c.lastQuiz} codeHtml={codeHtml} />
                </div>
              </section>
            )}
          </>
        ) : (
          <div className="mt-8 rounded-xl border border-dashed border-border p-6 md:p-8">
            <PenLine className="size-8 text-fg-faint" strokeWidth={1.5} />
            <p className="mt-3 font-medium">This lesson hasn&apos;t been written yet</p>
            <p className="mt-1 text-sm text-fg-muted">
              Copy the prompt, send it to ChatGPT or Claude, then paste the full answer — the lesson and its quiz are created
              from it.
            </p>
            <div className="mt-5 flex flex-wrap items-start gap-3">
              <Link
                href={`/learn/${c.slug}/edit`}
                className="inline-flex items-center gap-1.5 rounded-lg bg-accent-strong px-4 py-1.5 text-sm font-medium text-white hover:opacity-90"
              >
                <Plus className="size-4" /> Add lesson
              </Link>
              <CopyPromptButton slug={c.slug} />
            </div>
          </div>
        )}

        {/* Personal notes on this topic */}
        <section className="mt-12 card p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 font-semibold"><NotebookPen className="size-4 text-fg-muted" /> Your notes on this topic</h2>
            <Link href={`/notes/new?concept=${c.slug}`} className="inline-flex items-center gap-1 rounded-lg border border-border px-2.5 py-1 text-sm hover:bg-bg-hover">
              <Plus className="size-4" /> Add a note
            </Link>
          </div>
          {myNotes.length === 0 ? (
            <p className="mt-2 text-sm text-fg-faint">Generate extra notes with the notes prompt — deep dives, comparisons, cheat sheets — and they appear here.</p>
          ) : (
            <ul className="mt-3 space-y-1">
              {myNotes.map((n) => (
                <li key={n.id}>
                  <Link href={`/notes/${n.id}`} className="block rounded-lg px-2 py-1.5 text-sm hover:bg-bg-subtle">
                    <span className="font-medium">{n.title}</span>
                    {n.summary && <span className="block truncate text-xs text-fg-faint">{n.summary}</span>}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Prev / next */}
        <nav aria-label="Lesson navigation" className="mt-14 grid gap-3 border-t border-border pt-6 sm:grid-cols-2">
          {c.prev ? (
            <Link href={`/learn/${c.prev.slug}`} className="group rounded-lg border border-border p-3 transition hover:bg-bg-subtle">
              <span className="flex items-center gap-1 text-xs text-fg-faint"><ArrowLeft className="size-3" />Previous</span>
              <span className="mt-0.5 block truncate text-sm font-medium">{c.prev.title}</span>
            </Link>
          ) : <span />}
          {c.next && (
            <Link href={`/learn/${c.next.slug}`} className="group rounded-lg border border-border p-3 text-right transition hover:bg-bg-subtle">
              <span className="flex items-center justify-end gap-1 text-xs text-fg-faint">Next<ArrowRight className="size-3" /></span>
              <span className="mt-0.5 block truncate text-sm font-medium">{c.next.title}</span>
            </Link>
          )}
        </nav>
      </article>

      {toc.length > 0 && (
        <aside className="hidden w-56 shrink-0 xl:block">
          <div className="sticky top-20 max-h-[calc(100dvh-6rem)] overflow-y-auto">
            <Toc items={toc} />
          </div>
        </aside>
      )}
    </div>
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
    <div className="card mt-6 flex flex-wrap items-center gap-4 p-5">
      <div className="min-w-0 flex-1 basis-56">
        <p className="font-semibold">
          {finished ? "Read it again in short parts" : read === 0 ? `Read it in ${parts.length} short parts` : next ? `Continue with part ${read + 1} of ${parts.length}` : "All parts read, take the quiz"}
        </p>
        <p className="text-sm text-fg-muted">
          {finished || !next ? "Your place is saved on every device." : `${next.title}, about ${next.minutes} min`}
        </p>
      </div>
      <Link href={`/learn/${c.slug}/read`} className="btn-primary">
        <BookOpen className="size-4" /> {read === 0 || finished ? "Start reading" : "Continue"}
      </Link>
    </div>
  );
}
