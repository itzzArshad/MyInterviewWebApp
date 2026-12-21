"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import clsx from "clsx";
import { FolderInput, Loader2, Pencil, Pin, Trash2 } from "lucide-react";
import { api } from "@/lib/api";
import type { NoteDetail, NoteFolder } from "@/lib/types";
import { SyncBadge } from "@/components/lesson/SyncBadge";
import { FolderPicker } from "./FolderPicker";

export function NoteActions({ note, folders }: { note: NoteDetail; folders: NoteFolder[] }) {
  const router = useRouter();
  const [pinned, setPinned] = useState(note.pinned);
  const [moving, setMoving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  async function patch(body: { pinned: boolean }) {
    await api(`/notes/${note.id}`, { method: "PATCH", body: JSON.stringify(body) });
    router.refresh();
  }

  async function remove() {
    if (!confirm(`Delete the note "${note.title}"? This cannot be undone here (GitHub keeps it in history).`)) return;
    setDeleting(true);
    await api(`/notes/${note.id}`, { method: "DELETE" });
    router.push(note.folderId ? `/notes?folder=${note.folderId}` : "/notes");
    router.refresh();
  }

  const icon = "flex size-10 items-center justify-center rounded-lg text-fg-muted hover:bg-bg-hover hover:text-fg";
  return (
    <div className="flex flex-wrap items-center gap-1">
      <Link href="/notes" className="mr-auto rounded-lg py-2 pr-3 font-semibold text-fg-muted hover:text-fg">All notes</Link>
      <SyncBadge sync={note.sync} endpoint={`/notes/${note.id}/sync`} />
      <button onClick={() => (setPinned(!pinned), patch({ pinned: !pinned }))} aria-pressed={pinned} aria-label={pinned ? "Unpin" : "Pin"} title={pinned ? "Unpin" : "Pin to the top"} className={clsx(icon, pinned && "text-fg")}>
        <Pin className={clsx("size-5", pinned && "fill-current")} />
      </button>
      <button onClick={() => setMoving(true)} aria-label="Move to a folder" title="Move to a folder" className={icon}><FolderInput className="size-5" /></button>
      <button onClick={remove} disabled={deleting} aria-label="Delete this note" title="Delete this note" className={icon}>
        {deleting ? <Loader2 className="size-5 animate-spin" /> : <Trash2 className="size-5" />}
      </button>
      <Link href={`/notes/${note.id}/edit`} className="btn-primary btn-sm ml-1"><Pencil className="size-4" /> Add to it</Link>

      {moving && (
        <FolderPicker
          folders={folders}
          current={note.folderId}
          title="Move note to…"
          onPick={async (folderId) => {
            await api(`/notes/${note.id}/move`, { method: "POST", body: JSON.stringify({ folderId }) });
            router.refresh();
          }}
          onClose={() => setMoving(false)}
        />
      )}
    </div>
  );
}
