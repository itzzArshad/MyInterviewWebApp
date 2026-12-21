import Link from "next/link";
import type { Metadata } from "next";
import { serverApi } from "@/lib/server-api";
import type { ConceptDetail, NoteDetail, NoteTree } from "@/lib/types";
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
    <div className="mx-auto max-w-3xl px-4 py-6 md:px-8 md:py-10">
      <NoteActions note={note} folders={tree.folders} />
      {/* The line to remember first, then your answers. */}
      <article className="mt-6">
        <header>
            {topic && <p className="mb-1 text-sm text-fg-muted">{topic.subject.title}</p>}
            <h1 className="title">{note.title}</h1>
            {remember && <RememberLine text={remember} className="mt-5 border-l-2 border-accent-strong pl-4 text-lg" />}
        </header>
        <div className="mt-8">
          <Sheet body={note.bodyMd} summary={note.summary} withLine={false} />
        </div>
      </article>
      <p className="mt-10 flex flex-wrap justify-between gap-2 border-t border-border pt-4 text-sm text-fg-muted">
        {topic ? <span>{topic.published ? "Lesson" : "Topic"}: <Link href={`/learn/${topic.slug}`} className="text-fg underline underline-offset-4">{topic.title}</Link>, {topic.chapter.title}</span> : <span />}
        <span>Last changed {new Date(note.updatedAt).toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" })}</span>
      </p>
    </div>
  );
}
