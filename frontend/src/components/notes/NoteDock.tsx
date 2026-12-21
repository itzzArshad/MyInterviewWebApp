"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import clsx from "clsx";
import { Loader2, NotebookPen, X } from "lucide-react";
import { api } from "@/lib/api";
import { emptyAnswers, isEmpty, parseContent, type NoteContent } from "@/lib/my-note";
import type { NoteDetail, NoteSummary } from "@/lib/types";
import { NoteForm, SaveStatus } from "./NoteForm";
import { draftKey, readDraft, useNoteSaver } from "./useNoteSaver";

const DockContext = createContext<{ open: () => void; isOpen: boolean } | null>(null);
/** Null outside a dock. */
export const useNoteDock = () => useContext(DockContext);

export interface NoteTopic {
  slug: string;
  title: string;
  subject: string;
}

/**
 * Your notebook next to the lesson: a page on the right of a wide screen, a sheet over the lower part of a small one.
 * The lesson stays readable while you write.
 */
export function NoteDock({ topic, children, active = true, below }: {
  topic: NoteTopic;
  children: React.ReactNode;
  /** false hides the notebook, for example during a quiz. */
  active?: boolean;
  /** Height of the header the page sits under on a wide screen. */
  below: "3.5rem" | "4.0625rem";
}) {
  const [wanted, setOpen] = useState(false);
  const open = wanted && active;
  // Stays mounted once opened, so closing never interrupts a save.
  const [used, setUsed] = useState(false);
  const show = useCallback(() => {
    setUsed(true);
    setOpen(true);
  }, []);
  const ctx = useMemo(() => ({ open: show, isOpen: open }), [show, open]);

  // A phone keyboard covers fixed elements: lift the sheet above it.
  const [keyboard, setKeyboard] = useState(0);
  useEffect(() => {
    const v = window.visualViewport;
    if (!v || !open) return;
    const measure = () => setKeyboard(Math.max(0, Math.round(window.innerHeight - v.height - v.offsetTop)));
    measure();
    v.addEventListener("resize", measure);
    v.addEventListener("scroll", measure);
    return () => {
      v.removeEventListener("resize", measure);
      v.removeEventListener("scroll", measure);
    };
  }, [open]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <DockContext.Provider value={ctx}>
      <div data-note={open ? "open" : "closed"} className={clsx("group/dock transition-[padding] duration-200", open ? "max-lg:pb-[62dvh] lg:pr-[27rem]" : "max-md:pb-20")}>{children}</div>

      {active && !open && (
        <button onClick={show} className={clsx("btn-primary fixed right-4 z-20 shadow-lg md:right-8 md:bottom-8", below === "3.5rem" ? "bottom-6" : "bottom-20 xl:hidden")}>
          <NotebookPen className="size-5" /> Write a note
        </button>
      )}

      <aside
        aria-label={`Your note on ${topic.title}`}
        data-subject={topic.subject}
        inert={!open}
        style={{ "--below": below, "--keyboard": `${keyboard}px` } as React.CSSProperties}
        className={clsx(
          "fixed z-40 flex flex-col bg-paper transition-transform duration-200 ease-out",
          "inset-x-0 bottom-(--keyboard) h-[min(62dvh,calc(100dvh-var(--keyboard)-3rem))] shadow-[0_-12px_40px_rgb(0_0_0/0.18)]",
          "lg:top-(--below) lg:right-0 lg:bottom-0 lg:left-auto lg:h-auto lg:w-[27rem] lg:border-l lg:border-border lg:shadow-none",
          !open && "max-lg:translate-y-[110%] lg:translate-x-[110%]",
        )}
      >
        {used && <Page topic={topic} open={open} onClose={() => setOpen(false)} />}
      </aside>
    </DockContext.Provider>
  );
}

function Page({ topic, open, onClose }: { topic: NoteTopic; open: boolean; onClose: () => void }) {
  const [note, setNote] = useState<NoteDetail | null | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    setError(null);
    findTopicNote(topic.slug).then(setNote).catch((e: Error) => setError(e.message));
  }, [topic.slug]);
  useEffect(load, [load]);

  if (note === undefined) {
    return (
      <div className="p-5">
        <div className="flex justify-end"><CloseButton onClose={onClose} /></div>
        {error ? (
          <>
            <p className="font-semibold">Your note could not be opened</p>
            <p className="mt-1 text-sm text-fg-muted">{error}</p>
            <button onClick={load} className="btn-primary btn-sm mt-4">Try again</button>
          </>
        ) : (
          <Loader2 className="mx-auto mt-8 size-6 animate-spin text-fg-muted" />
        )}
      </div>
    );
  }
  return <Editor topic={topic} note={note} open={open} onClose={onClose} />;
}

function Editor({ topic, note, open, onClose }: { topic: NoteTopic; note: NoteDetail | null; open: boolean; onClose: () => void }) {
  const key = draftKey(topic.slug);
  const [content, setContent] = useState<NoteContent>(
    () => readDraft(key)?.content ?? (note ? parseContent(note.bodyMd) : { kind: "answers", answers: emptyAnswers() }),
  );
  const { state, change, finish } = useNoteSaver(note, topic.slug, null, key);
  const title = note?.title ?? topic.title;

  // Text that never reached the server last time.
  useEffect(() => {
    const d = readDraft(key);
    if (d) change(d);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!open) void finish();
  }, [open, finish]);

  return (
    <>
      <header className="flex items-center gap-3 bg-book py-2.5 pr-2 pl-5 text-book-ink">
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-xl">{topic.title}</h2>
          <SaveStatus state={isEmpty(content) ? "idle" : state} onColour />
        </div>
        <CloseButton onClose={onClose} onColour />
      </header>
      <div className="safe-bottom flex-1 overflow-y-auto overscroll-contain px-5 pb-6 *:*:first:border-t-0">
        <NoteForm
          content={content}
          focusFirst={open}
          onChange={(c) => {
            setContent(c);
            change({ title, content: c });
          }}
        />
      </div>
    </>
  );
}

function CloseButton({ onClose, onColour }: { onClose: () => void; onColour?: boolean }) {
  return (
    <button onClick={onClose} aria-label="Close the note" title="Close (Esc)" className={clsx("flex size-11 shrink-0 items-center justify-center rounded-lg", onColour ? "hover:bg-black/15" : "text-fg-muted hover:bg-bg-hover hover:text-fg")}>
      <X className="size-5" />
    </button>
  );
}

/** The note you write beside a lesson: the newest one that uses the five questions. */
async function findTopicNote(slug: string): Promise<NoteDetail | null> {
  const list = await api<NoteSummary[]>(`/notes?concept=${encodeURIComponent(slug)}`);
  for (const n of list) {
    const detail = await api<NoteDetail>(`/notes/${n.id}`);
    if (parseContent(detail.bodyMd).kind === "answers") return detail;
  }
  return null;
}
