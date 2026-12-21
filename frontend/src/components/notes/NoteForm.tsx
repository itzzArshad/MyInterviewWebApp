"use client";

import { useEffect, useRef } from "react";
import clsx from "clsx";
import { Check, Code2, CloudOff } from "lucide-react";
import { PROMPTS, type Answers, type NoteContent } from "@/lib/my-note";
import type { SaveState } from "./useNoteSaver";

/** The questions of a note on one quiet page. No toolbar: you write, it saves. */
export function NoteForm({ content, onChange, focusFirst = false, wide = false }: {
  content: NoteContent; onChange: (c: NoteContent) => void; focusFirst?: boolean;
  /** Questions beside the answers, the way the finished note is laid out. */
  wide?: boolean;
}) {
  if (content.kind === "text") {
    return <Writing wide={wide} label="Your note" ask="Write in your own words." rows={12} value={content.text} autoFocus={focusFirst} onChange={(text) => onChange({ kind: "text", text })} />;
  }
  const set = (key: keyof Answers, value: string) => onChange({ kind: "answers", answers: { ...content.answers, [key]: value } });
  return (
    <div>
      {PROMPTS.map((p, i) => (
        <Writing
          key={p.key}
          wide={wide}
          label={p.heading}
          ask={p.ask}
          rows={p.rows}
          value={content.answers[p.key]}
          autoFocus={focusFirst && i === 0}
          code={p.key === "example"}
          onChange={(v) => set(p.key, v)}
        />
      ))}
    </div>
  );
}

function Writing({ label, ask, rows, value, onChange, autoFocus, code, wide }: {
  label: string; ask: string; rows: number; value: string; onChange: (v: string) => void; autoFocus?: boolean; code?: boolean; wide?: boolean;
}) {
  const ref = useRef<HTMLTextAreaElement>(null);

  // Grow with the text, so there is only ever one thing to scroll.
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
  }, [value]);

  useEffect(() => {
    if (autoFocus) ref.current?.focus({ preventScroll: true });
  }, [autoFocus]);

  /** Replaces the selection and keeps the caret where you expect it (and undo working). */
  const insert = (text: string, caretBack = 0) => {
    const el = ref.current!;
    el.focus();
    const at = el.selectionStart + text.length - caretBack;
    if (document.execCommand("insertText", false, text)) {
      el.setSelectionRange(at, at);
    } else {
      onChange(value.slice(0, el.selectionStart) + text + value.slice(el.selectionEnd));
      requestAnimationFrame(() => el.setSelectionRange(at, at));
    }
  };

  function onKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key !== "Enter" || e.shiftKey || e.nativeEvent.isComposing) return;
    const el = e.currentTarget;
    const start = value.lastIndexOf("\n", el.selectionStart - 1) + 1;
    const line = value.slice(start, el.selectionStart);
    const m = /^(\s*)([-*]|(\d+)\.)\s(.*)$/.exec(line);
    if (!m) return;
    e.preventDefault();
    if (!m[4].trim()) {
      el.setSelectionRange(start, el.selectionStart); // an empty item ends the list
      insert("\n");
    } else {
      insert(`\n${m[1]}${m[3] ? `${Number(m[3]) + 1}.` : m[2]} `);
    }
  }

  return (
    <div className={clsx("group/q border-t border-border py-5", wide && "md:grid md:grid-cols-[10rem_1fr] md:gap-8 md:py-7")}>
      <div className={clsx("flex items-baseline justify-between gap-2", wide && "md:flex-col md:justify-start")}>
        <label className="text-lg font-bold group-focus-within/q:text-book-text" htmlFor={`note-${label}`}>{label}</label>
        {code && (
          <button type="button" onClick={() => insert(`${value && !value.endsWith("\n") ? "\n" : ""}\`\`\`java\n\n\`\`\`\n`, 5)} className="inline-flex items-center gap-1.5 rounded px-1.5 py-0.5 text-sm text-fg-muted hover:bg-bg-hover hover:text-fg">
            <Code2 className="size-4" /> Add code
          </button>
        )}
      </div>
      <textarea
        ref={ref}
        id={`note-${label}`}
        value={value}
        rows={rows}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={onKeyDown}
        placeholder={ask}
        className="note-text mt-1.5 block w-full resize-none overflow-hidden bg-transparent caret-book-text outline-none placeholder:text-fg-faint md:mt-0"
      />
    </div>
  );
}

export function SaveStatus({ state, onColour }: { state: SaveState; onColour?: boolean }) {
  return (
    <span aria-live="polite" className={clsx("inline-flex min-h-5 items-center gap-1.5 text-sm", !onColour && "text-fg-muted")}>
      {state === "saving" && "Saving"}
      {state === "saved" && <><Check className="size-4" /> Saved</>}
      {state === "failed" && <><CloudOff className="size-4" /> Kept on this device, trying again</>}
    </span>
  );
}
