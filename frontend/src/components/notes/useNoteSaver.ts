"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "@/lib/api";
import { composeNote, isEmpty, type NoteContent } from "@/lib/my-note";
import type { NoteDetail } from "@/lib/types";

export type SaveState = "idle" | "saving" | "saved" | "failed";

interface Draft {
  title: string;
  content: NoteContent;
}

const SAVE_AFTER = 900;
const RETRY_AFTER = 8000;
const BACKUP_AFTER = 60_000;

export const draftKey = (id: string) => `academy.note.${id}`;

export function readDraft(key: string): Draft | null {
  try {
    const d = JSON.parse(localStorage.getItem(key) ?? "null") as Draft | null;
    return d?.content && typeof d.title === "string" ? d : null;
  } catch {
    return null;
  }
}

function writeDraft(key: string, d: Draft | null) {
  try {
    if (d) localStorage.setItem(key, JSON.stringify(d));
    else localStorage.removeItem(key);
  } catch {
    /* storage unavailable: the server copy is still saved */
  }
}

/**
 * Saves a note while you type. One request at a time, always the latest text; until the server has it, the text is
 * also kept in this browser. The GitHub copy is made once you pause or leave, not on every keystroke.
 */
export function useNoteSaver(initial: NoteDetail | null, conceptSlug: string | null, folderId: number | null, storageKey: string) {
  const [state, setState] = useState<SaveState>("idle");
  const note = useRef(initial);
  const latest = useRef<Draft | null>(null);
  const running = useRef<Promise<void> | null>(null);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const backupTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const needsBackup = useRef(false);

  const backup = useCallback(() => {
    if (backupTimer.current) clearTimeout(backupTimer.current);
    if (!needsBackup.current || !note.current) return;
    needsBackup.current = false;
    // keepalive: this also runs while the page is closing. If it fails, Settings can still back the note up.
    api(`/notes/${note.current.id}/sync`, { method: "POST", keepalive: true }).catch(() => (needsBackup.current = true));
  }, []);

  const flush = useCallback((): Promise<void> => {
    if (saveTimer.current) clearTimeout(saveTimer.current);
    if (running.current) return running.current;
    const run = async () => {
      while (latest.current) {
        const draft = latest.current;
        setState("saving");
        try {
          const markdown = composeNote(draft.title, draft.content, note.current);
          note.current = note.current
            ? await api<NoteDetail>(`/notes/${note.current.id}`, { method: "PATCH", body: JSON.stringify({ markdown, sync: false }) })
            : await api<NoteDetail>("/notes", { method: "POST", body: JSON.stringify({ markdown, conceptSlug, folderId, sync: false }) });
        } catch {
          setState("failed");
          saveTimer.current = setTimeout(() => void flush(), RETRY_AFTER);
          return;
        }
        needsBackup.current = true;
        if (latest.current === draft) {
          latest.current = null;
          writeDraft(storageKey, null);
        }
      }
      setState((s) => (s === "saving" ? "saved" : s));
      if (backupTimer.current) clearTimeout(backupTimer.current);
      backupTimer.current = setTimeout(backup, BACKUP_AFTER);
    };
    running.current = run().finally(() => (running.current = null));
    return running.current;
  }, [backup, conceptSlug, folderId, storageKey]);

  const change = useCallback(
    (draft: Draft) => {
      if (saveTimer.current) clearTimeout(saveTimer.current);
      if (isEmpty(draft.content) || !draft.title.trim()) {
        latest.current = null; // nothing worth saving; the last saved version stays
        writeDraft(storageKey, null);
        setState("idle");
        return;
      }
      latest.current = draft;
      writeDraft(storageKey, draft);
      saveTimer.current = setTimeout(() => void flush(), SAVE_AFTER);
    },
    [flush, storageKey],
  );

  /** Saves what is left and makes the GitHub copy. */
  const finish = useCallback(async () => {
    await flush();
    if (latest.current && !running.current) await flush();
    backup();
    return note.current;
  }, [backup, flush]);

  useEffect(() => {
    const hide = () => document.visibilityState === "hidden" && void finish();
    document.addEventListener("visibilitychange", hide);
    return () => {
      document.removeEventListener("visibilitychange", hide);
      void finish();
    };
  }, [finish]);

  return { state, change, finish, current: note };
}
