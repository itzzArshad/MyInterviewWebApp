import type { Metadata } from "next";
import { serverApi } from "@/lib/server-api";
import type { ConceptDetail, NoteDetail } from "@/lib/types";
import { NoteDesk } from "@/components/notes/NoteDesk";

export const metadata: Metadata = { title: "Edit note" };

export default async function EditNotePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const note = await serverApi<NoteDetail>(`/notes/${id}`);
  const c = note.conceptSlug ? await serverApi<ConceptDetail>(`/learn/concepts/${note.conceptSlug}`) : null;
  return <NoteDesk key={note.id} note={note} topic={c && { slug: c.slug, title: c.title, subject: c.subject.slug }} />;
}
