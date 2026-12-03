"use client";

import { useState } from "react";
import clsx from "clsx";
import { Folder, FolderRoot, Loader2, X } from "lucide-react";
import type { NoteFolder } from "@/lib/types";
import { buildTree, flatten, subtreeIds } from "./folders";

/** Modal list of folders to move a note or folder into. */
export function FolderPicker({
  folders,
  current,
  exclude,
  title,
  onPick,
  onClose,
}: {
  folders: NoteFolder[];
  current: number | null;
  /** a folder being moved: itself and its descendants are not valid targets */
  exclude?: number;
  title: string;
  onPick: (folderId: number | null) => Promise<void>;
  onClose: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const tree = buildTree(folders);
  const blocked = exclude != null ? subtreeIds(tree, exclude) : new Set<number>();
  const options = flatten(tree).filter((f) => !blocked.has(f.id));

  async function pick(id: number | null) {
    setBusy(true);
    try {
      await onPick(id);
      onClose();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/30 px-4 pt-[12vh]" onClick={onClose}>
      <div onClick={(e) => e.stopPropagation()} className="w-full max-w-sm overflow-hidden rounded-xl border border-border bg-bg-elevated shadow-2xl">
        <div className="flex items-center justify-between border-b border-border px-4 py-3">
          <p className="text-sm font-semibold">{title}</p>
          <button onClick={onClose} aria-label="Close" className="text-fg-faint hover:text-fg">
            <X className="size-4" />
          </button>
        </div>
        <ul className="max-h-80 overflow-y-auto p-1.5">
          <li>
            <button
              disabled={busy}
              onClick={() => pick(null)}
              className={clsx("flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-sm hover:bg-bg-hover", current == null && "font-medium text-accent")}
            >
              <FolderRoot className="size-4" /> Top level
            </button>
          </li>
          {options.map((f) => (
            <li key={f.id}>
              <button
                disabled={busy}
                onClick={() => pick(f.id)}
                style={{ paddingLeft: `${0.75 + f.depth * 1}rem` }}
                className={clsx("flex w-full items-center gap-2 rounded-md py-2 pr-3 text-left text-sm hover:bg-bg-hover", current === f.id && "font-medium text-accent")}
              >
                <Folder className="size-4 shrink-0 text-fg-faint" /> <span className="truncate">{f.name}</span>
              </button>
            </li>
          ))}
        </ul>
        {busy && <Loader2 className="mx-auto mb-3 size-4 animate-spin text-fg-faint" />}
      </div>
    </div>
  );
}
