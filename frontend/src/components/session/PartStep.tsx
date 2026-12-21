"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowRight, Loader2, Mic } from "lucide-react";
import { api } from "@/lib/api";
import type { ProgressView } from "@/lib/types";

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
  lessonTitle,
  part,
  onDone,
}: {
  slug: string;
  lessonTitle: string;
  part: PartContent;
  onDone: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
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
      <p className="text-sm text-fg-muted">
        {lessonTitle} · part {part.number} of {part.total} · about {part.minutes} min
      </p>
      <h1 ref={top} tabIndex={-1} className="mt-1 mb-6 text-2xl font-bold outline-none md:text-3xl">
        {part.title}
      </h1>
      <div className="part-body">{part.body}</div>

      <div className="card mt-10 p-5">
        <p className="flex items-center gap-2 font-semibold">
          <Mic className="size-4 text-accent" /> Say it before you move on
        </p>
        <p className="mt-1 text-sm text-fg-muted">
          Look away and explain this part out loud in two sentences, as if a teammate asked. If you get stuck, scroll up once.
        </p>
        <button onClick={next} disabled={busy} className="btn-primary mt-4 w-full sm:w-auto">
          {busy && <Loader2 className="size-4 animate-spin" />} I said it, continue <ArrowRight className="size-4" />
        </button>
        {error && <p role="alert" className="mt-3 text-sm text-danger">{error}</p>}
      </div>
    </article>
  );
}
