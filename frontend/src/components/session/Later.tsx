"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Inbox, X } from "lucide-react";

const KEY = "academy.later";
const CHANGED = "academy:later";

function read(): string[] {
  try {
    const v: unknown = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(v) ? v.filter((x) => typeof x === "string") : [];
  } catch {
    return [];
  }
}

/** Thoughts you parked while studying. They stay on this device. */
function useLater() {
  const [items, setItems] = useState<string[]>([]);
  useEffect(() => {
    const sync = () => setItems(read());
    sync();
    window.addEventListener(CHANGED, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(CHANGED, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);
  const save = (next: string[]) => {
    setItems(next);
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
      window.dispatchEvent(new Event(CHANGED));
    } catch {
      /* storage unavailable */
    }
  };
  return { items, add: (t: string) => save([...read(), t]), remove: (i: number) => save(read().filter((_, n) => n !== i)) };
}

/** A stray thought goes in here, so you can let go of it and keep reading. */
export function LaterButton() {
  const { add } = useLater();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [saved, setSaved] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) input.current?.focus();
  }, [open]);
  useEffect(() => {
    if (!saved) return;
    const t = setTimeout(() => setSaved(false), 1800);
    return () => clearTimeout(t);
  }, [saved]);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (text.trim()) {
      add(text.trim());
      setSaved(true);
    }
    setText("");
    setOpen(false);
  }

  return (
    <div className="relative">
      <button onClick={() => setOpen((o) => !o)} aria-expanded={open} className="btn-ghost btn-sm px-2.5" title="Park a thought for later">
        {saved ? <Check className="size-4 text-success" /> : <Inbox className="size-4" />} <span aria-live="polite">{saved ? "Parked" : "Later"}</span>
      </button>
      {open && (
        <form onSubmit={submit} onKeyDown={(e) => { if (e.key === "Escape") { e.stopPropagation(); setOpen(false); } }}
          className="card absolute top-11 right-0 z-50 w-[min(20rem,calc(100vw-1.5rem))] p-4 shadow-xl">
          <label htmlFor="later" className="font-semibold">Something on your mind?</label>
          <p className="mt-0.5 mb-3 text-sm text-fg-muted">Park it here and look at it after the session.</p>
          <div className="flex gap-2">
            <input ref={input} id="later" value={text} onChange={(e) => setText(e.target.value)} maxLength={200} autoComplete="off" className="field min-w-0" />
            <button className="btn-primary shrink-0">Park</button>
          </div>
        </form>
      )}
    </div>
  );
}

/** What you parked, once you are done. Nothing is shown when the list is empty. */
export function LaterCard() {
  const { items, remove } = useLater();
  if (items.length === 0) return null;
  return (
    <section className="card p-5 text-left md:col-span-2 md:p-6">
      <h2 className="text-lg">Parked for later</h2>
      <ul className="mt-2 divide-y divide-border">
        {items.map((t, i) => (
          <li key={`${i}-${t}`} className="flex items-center gap-3 py-1.5">
            <span className="min-w-0 flex-1 break-words">{t}</span>
            <button onClick={() => remove(i)} aria-label={`Remove: ${t}`} className="flex size-9 shrink-0 items-center justify-center rounded-lg text-fg-muted hover:bg-bg-hover hover:text-fg"><X className="size-4" /></button>
          </li>
        ))}
      </ul>
    </section>
  );
}
