import Link from "next/link";
import type { Metadata } from "next";
import { serverApi } from "@/lib/server-api";
import type { ConceptDetail, NoteDetail, NoteTree } from "@/lib/types";
import { Pattern } from "@/components/book/Pattern";
import { parseContent } from "@/lib/my-note";
import { NoteActions } from "@/components/notes/NoteActions";
import { NotePage as Sheet, RememberLine } from "@/components/notes/NotePage";

type Params = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { id } = await params;
  const n = await serverApi<NoteDetail>(`/notes/${id}`);
  return { title: n.title };
}

export default async function NotePage({ params }: Params) {
  const { id } = await params;
  const [note, tree] = await Promise.all([serverApi<NoteDetail>(`/notes/${id}`), serverApi<NoteTree>("/notes/tree")]);
  const topic = note.conceptSlug ? await serverApi<ConceptDetail>(`/learn/concepts/${note.conceptSlug}`) : null;

  const content = parseContent(note.bodyMd);
  const remember = content.kind === "answers" ? content.answers.remember : note.summary;

  return (
    <div data-subject={topic?.subject.slug ?? "none"} className="mx-auto max-w-6xl px-4 py-6 md:px-8 md:py-10">
      <NoteActions note={note} folders={tree.folders} />
      {/* An open book: the cover with the line to remember on the left, your answers on the right. */}
      <article className="mt-5 grid bg-paper lg:grid-cols-[22rem_1fr]">
        <header className="flex flex-col bg-book text-book-ink">
          <Pattern seed={topic?.slug ?? note.title} family={topic?.chapter.slug ?? "other"} cols={8} rows={2} className="block w-full lg:hidden" />
          <div className="px-5 py-8 md:px-8 lg:sticky lg:top-24">
            <h1 className="text-4xl leading-[0.98] md:text-5xl">{note.title}</h1>
            {remember && <RememberLine text={remember} className="mt-6 text-xl md:text-2xl" />}
          </div>
          <Pattern seed={topic?.slug ?? note.title} family={topic?.chapter.slug ?? "other"} cols={4} rows={3} className="mt-auto hidden w-full lg:block" />
        </header>
        <div className="min-w-0 px-5 py-8 md:px-10 md:py-10">
          <Sheet body={note.bodyMd} summary={note.summary} withLine={false} />
        </div>
      </article>
      <p className="mt-4 flex flex-wrap justify-between gap-2 px-1 text-sm text-fg-muted">
        {topic ? <span>{topic.published ? "Lesson" : "Topic"}: <Link href={`/learn/${topic.slug}`} className="text-fg underline underline-offset-4">{topic.title}</Link>, {topic.chapter.title}</span> : <span />}
        <span>Last changed {new Date(note.updatedAt).toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" })}</span>
      </p>
    </div>
  );
}
