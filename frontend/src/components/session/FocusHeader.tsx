"use client";

import Link from "next/link";
import { X } from "lucide-react";

/** Top bar of the distraction-free screens: leave at any time, see how far you are. */
export function FocusHeader({ exitHref, done, total, label, children }: {
  exitHref: string; done: number; total: number; label: string;
  /** Tools of a timed session. */
  children?: React.ReactNode;
}) {
  return (
    <header className="safe-top sticky top-0 z-30 border-b border-border bg-bg">
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-2 px-2 md:px-6">
        <Link href={exitHref} aria-label="Leave, your progress is saved" title="Leave, your progress is saved" className="flex size-10 shrink-0 items-center justify-center rounded-xl text-fg-muted hover:bg-bg-hover hover:text-fg">
          <X className="size-5" />
        </Link>
        <div role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={total} aria-valuenow={done} className="flex min-w-8 flex-1 gap-1">
          {Array.from({ length: total }, (_, i) => (
            <span key={i} className={`h-1 min-w-0 flex-1 rounded-full transition-colors duration-300 ${i < done ? "bg-accent-strong" : "bg-track"}`} />
          ))}
        </div>
        {children ?? <span className="max-w-[45%] truncate px-2 text-sm font-semibold">{label}</span>}
      </div>
    </header>
  );
}
