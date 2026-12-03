import type { Metadata } from "next";
import { serverApi } from "@/lib/server-api";
import type { ConceptDetail, NoteDetail, NoteTree } from "@/lib/types";
import { NoteEditor, type ConceptContext } from "@/components/notes/NoteEditor";

export const metadata: Metadata = { title: "Edit note" };

export default async function EditNotePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [note, tree] = await Promise.all([serverApi<NoteDetail>(`/notes/${id}`), serverApi<NoteTree>("/notes/tree")]);
  let ctx: ConceptContext | null = null;
  if (note.conceptSlug) {
    const c = await serverApi<ConceptDetail>(`/learn/concepts/${note.conceptSlug}`);
    ctx = { slug: c.slug, title: c.title, subjectTitle: c.subject.title, chapterTitle: c.chapter.title };
  }
  return <NoteEditor note={note} folders={tree.folders} initialFolderId={note.folderId} concept={ctx} />;
}
