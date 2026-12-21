import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { serverApi } from "@/lib/server-api";
import type { ConceptDetail, NoteSummary, NoteTree, PathNode } from "@/lib/types";
import { NoteDesk } from "@/components/notes/NoteDesk";
import { TopicPicker } from "@/components/notes/TopicPicker";

export const metadata: Metadata = { title: "Write a note" };

type Search = { searchParams: Promise<{ folder?: string; concept?: string; free?: string }> };

export default async function NewNotePage({ searchParams }: Search) {
  const { folder, concept, free } = await searchParams;
  if (concept) {
    const [c, existing] = await Promise.all([
      serverApi<ConceptDetail>(`/learn/concepts/${encodeURIComponent(concept)}`),
      serverApi<NoteSummary[]>(`/notes?concept=${encodeURIComponent(concept)}`),
    ]);
    // One note per topic: keep adding to the one you have.
    if (existing.length > 0) redirect(`/notes/${existing[0].id}/edit`);
    return <NoteDesk note={null} topic={{ slug: c.slug, title: c.title, subject: c.subject.slug }} />;
  }
  if (free) {
    const tree = await serverApi<NoteTree>("/notes/tree");
    return <NoteDesk note={null} topic={null} folderId={tree.folders.some((f) => f.id === Number(folder)) ? Number(folder) : null} />;
  }
  const paths = await serverApi<PathNode[]>("/learn/tree");
  return <TopicPicker subjects={paths.flatMap((p) => p.subjects)} freeHref={`/notes/new?free=1${folder ? `&folder=${encodeURIComponent(folder)}` : ""}`} />;
}
