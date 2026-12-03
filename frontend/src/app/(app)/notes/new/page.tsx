import type { Metadata } from "next";
import { serverApi } from "@/lib/server-api";
import type { ConceptDetail, NoteTree } from "@/lib/types";
import { NoteEditor, type ConceptContext } from "@/components/notes/NoteEditor";

export const metadata: Metadata = { title: "New note" };

export default async function NewNotePage({ searchParams }: { searchParams: Promise<{ folder?: string; concept?: string }> }) {
  const { folder, concept } = await searchParams;
  const tree = await serverApi<NoteTree>("/notes/tree");
  let ctx: ConceptContext | null = null;
  if (concept) {
    const c = await serverApi<ConceptDetail>(`/learn/concepts/${encodeURIComponent(concept)}`);
    ctx = { slug: c.slug, title: c.title, subjectTitle: c.subject.title, chapterTitle: c.chapter.title };
  }
  const folderId = folder && tree.folders.some((f) => f.id === Number(folder)) ? Number(folder) : null;
  return <NoteEditor folders={tree.folders} initialFolderId={folderId} concept={ctx} />;
}
