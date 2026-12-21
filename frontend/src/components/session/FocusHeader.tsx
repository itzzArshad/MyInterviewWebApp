"use client";

import Link from "next/link";
import { X } from "lucide-react";

/** Top bar of the distraction-free screens: leave at any time, see how far you are. */
export function FocusHeader({ exitHref, done, total, label }: { exitHref: string; done: number; total: number; label: string }) {
  return (
    <header className="safe-top sticky top-0 z-30 bg-bg/90 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-3xl items-center gap-3 px-4 md:px-8">
        <Link href={exitHref} aria-label="Leave, your progress is saved" title="Leave, your progress is saved" className="flex size-10 shrink-0 items-center justify-center rounded-full text-fg-muted hover:bg-bg-hover hover:text-fg">
          <X className="size-5" />
        </Link>
        <div role="progressbar" aria-label="Progress" aria-valuemin={0} aria-valuemax={total} aria-valuenow={done} className="flex flex-1 gap-1">
          {Array.from({ length: total }, (_, i) => (
            <span key={i} className={`h-2 flex-1 rounded-full transition-colors duration-300 ${i < done ? "bg-accent" : "bg-bg-hover"}`} />
          ))}
        </div>
        <span className="shrink-0 text-sm text-fg-muted tabular-nums">{label}</span>
      </div>
    </header>
  );
}
