"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowRight, Loader2, NotebookPen } from "lucide-react";
import { api } from "@/lib/api";
import type { ProgressView } from "@/lib/types";
import { useNoteDock } from "@/components/notes/NoteDock";

export interface PartContent {
  /** 1-based position in the lesson. */
  number: number;
  total: number;
  title: string;
  minutes: number;
  body: React.ReactNode;
}

/** One short lesson part. Moving on saves your place, on every device. */
export function PartStep({
  slug,
  part,
  onDone,
}: {
  slug: string;
  part: PartContent;
  onDone: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const dock = useNoteDock();
  const top = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    window.scrollTo(0, 0);
    top.current?.focus({ preventScroll: true });
  }, [part.number]);

  async function next() {
    setBusy(true);
    setError(null);
    try {
      await api<ProgressView>(`/learn/concepts/${slug}/progress`, { method: "PUT", body: JSON.stringify({ partsRead: part.number }) });
      onDone();
    } catch (e) {
      setError(`Your place was not saved: ${(e as Error).message}`);
    } finally {
      setBusy(false);
    }
  }

  return (
    <article>
      <p className="text-fg-muted">
        Part {part.number} of {part.total}, about {part.minutes} min
      </p>
      <h1 ref={top} tabIndex={-1} className="mt-2 mb-8 text-4xl leading-none outline-none md:text-5xl">
        {part.title}
      </h1>
      <div className="part-body">{part.body}</div>

      <section className="mt-14 border-t-4 border-fg pt-5">
        <h2 className="text-2xl">Now say it without looking</h2>
        <p className="mt-1.5 max-w-prose text-fg-muted">
          Explain this part out loud in two sentences, as if a teammate asked. Then write down the bit you want to keep.
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          <button onClick={next} disabled={busy} className="btn-primary max-sm:w-full">
            {busy && <Loader2 className="size-4 animate-spin" />} {part.number === part.total ? "Finish reading" : "Next part"} <ArrowRight className="size-4" />
          </button>
          {dock && !dock.isOpen && (
            <button onClick={dock.open} className="btn-secondary max-sm:w-full"><NotebookPen className="size-4" /> Write it down</button>
          )}
        </div>
        {error && <p role="alert" className="mt-3 text-sm text-danger">{error}</p>}
      </section>
    </article>
  );
}
