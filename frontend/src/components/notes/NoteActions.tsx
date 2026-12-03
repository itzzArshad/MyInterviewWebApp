"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import clsx from "clsx";
import { FolderInput, Loader2, Pencil, Pin, Star, Trash2 } from "lucide-react";
import { api } from "@/lib/api";
import type { NoteDetail, NoteFolder } from "@/lib/types";
import { SyncBadge } from "@/components/lesson/SyncBadge";
import { FolderPicker } from "./FolderPicker";

export function NoteActions({ note, folders }: { note: NoteDetail; folders: NoteFolder[] }) {
  const router = useRouter();
  const [pinned, setPinned] = useState(note.pinned);
  const [favorite, setFavorite] = useState(note.favorite);
  const [moving, setMoving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  async function patch(body: { pinned?: boolean; favorite?: boolean }) {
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

  const btn = "inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-sm transition";
  return (
    <div className="flex flex-wrap items-center gap-2">
      <button onClick={() => (setPinned(!pinned), patch({ pinned: !pinned }))} aria-pressed={pinned}
        className={clsx(btn, pinned ? "border-accent/40 bg-accent-soft text-accent" : "border-border text-fg-muted hover:bg-bg-hover")}>
        <Pin className="size-4" /> {pinned ? "Pinned" : "Pin"}
      </button>
      <button onClick={() => (setFavorite(!favorite), patch({ favorite: !favorite }))} aria-pressed={favorite}
        className={clsx(btn, favorite ? "border-warning/40 bg-warning/10 text-warning" : "border-border text-fg-muted hover:bg-bg-hover")}>
        <Star className={clsx("size-4", favorite && "fill-current")} /> Favourite
      </button>
      <button onClick={() => setMoving(true)} className={clsx(btn, "border-border text-fg-muted hover:bg-bg-hover")}>
        <FolderInput className="size-4" /> Move
      </button>
      <Link href={`/notes/${note.id}/edit`} className={clsx(btn, "border-border text-fg-muted hover:bg-bg-hover")}>
        <Pencil className="size-4" /> Edit
      </Link>
      <button onClick={remove} disabled={deleting} className={clsx(btn, "border-border text-danger hover:bg-danger/10")}>
        {deleting ? <Loader2 className="size-4 animate-spin" /> : <Trash2 className="size-4" />} Delete
      </button>
      <span className="ml-auto"><SyncBadge sync={note.sync} endpoint={`/notes/${note.id}/sync`} /></span>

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
