import Link from "next/link";
import type { Metadata } from "next";
import { BookOpen, ChevronRight, Hash } from "lucide-react";
import { serverApi } from "@/lib/server-api";
import type { NoteDetail, NoteTree } from "@/lib/types";
import { extractToc } from "@/lib/toc";
import { Markdown } from "@/components/markdown/Markdown";
import { Toc } from "@/components/learn/Toc";
import { NoteActions } from "@/components/notes/NoteActions";

type Params = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { id } = await params;
  const n = await serverApi<NoteDetail>(`/notes/${id}`);
  return { title: n.title };
}

export default async function NotePage({ params }: Params) {
  const { id } = await params;
  const [note, tree] = await Promise.all([serverApi<NoteDetail>(`/notes/${id}`), serverApi<NoteTree>("/notes/tree")]);
  const toc = extractToc(note.bodyMd);

  return (
    <div className="mx-auto flex max-w-6xl gap-12 px-5 py-8 md:px-12 md:py-12">
      <article className="min-w-0 flex-1 xl:max-w-3xl">
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1 text-sm text-fg-faint">
          <Link href="/notes" className="hover:text-fg">Notes</Link>
          {note.folderPath.map((f) => (
            <span key={f.id} className="flex items-center gap-1">
              <ChevronRight className="size-3" />
              <Link href={`/notes?folder=${f.id}`} className="hover:text-fg">{f.name}</Link>
            </span>
          ))}
        </nav>

        <h1 className="mt-4 text-3xl leading-tight font-bold tracking-tight md:text-4xl">{note.title}</h1>
        {note.summary && <p className="mt-3 text-lg leading-relaxed text-fg-muted">{note.summary}</p>}

        <div className="mt-4 flex flex-wrap items-center gap-2 text-xs">
          {note.conceptSlug && (
            <Link href={`/learn/${note.conceptSlug}`} className="inline-flex items-center gap-1 rounded-md bg-accent-soft px-2 py-1 text-accent hover:underline">
              <BookOpen className="size-3.5" /> {note.conceptTitle}
            </Link>
          )}
          {note.tags.map((t) => (
            <Link key={t} href={`/notes?tag=${encodeURIComponent(t)}`} className="inline-flex items-center rounded-md border border-border px-2 py-1 text-fg-muted hover:bg-bg-hover">
              <Hash className="size-3" />{t}
            </Link>
          ))}
          <span className="text-fg-faint">Updated {new Date(note.updatedAt).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" })}</span>
        </div>

        <div className="mt-5">
          <NoteActions note={note} folders={tree.folders} />
        </div>

        <div className="mt-6">
          <Markdown source={note.bodyMd} />
        </div>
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
