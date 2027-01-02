"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ChevronDown, Loader2 } from "lucide-react";
import { api } from "@/lib/api";
import type { BankItem } from "@/lib/types";
import { MasteryPill } from "@/components/learn/badges";

/** What was loaded last, so coming back is instant. Refreshed in the background. */
let last: BankItem[] | null = null;

/** Every interview question by subject. Over a thousand rows, so only opened subjects are drawn. */
export function QuestionBank() {
  const [bank, setBank] = useState<BankItem[] | null>(last);
  const [failed, setFailed] = useState(false);
  const [open, setOpen] = useState<Set<string>>(new Set());

  useEffect(() => {
    api<BankItem[]>("/interview/bank").then((b) => setBank((last = b))).catch(() => setFailed(true));
  }, []);

  if (!bank) return failed ? <p className="text-sm text-fg-muted">The questions could not be loaded. Reload the page to try again.</p> : <Loader2 className="size-5 animate-spin text-fg-muted" />;
  if (bank.length === 0) return <p className="text-sm text-fg-faint">No questions yet. Write a lesson first.</p>;

  const bySubject = new Map<string, BankItem[]>();
  for (const b of bank) {
    const list = bySubject.get(b.subjectTitle);
    if (list) list.push(b);
    else bySubject.set(b.subjectTitle, [b]);
  }
  const toggle = (subject: string) =>
    setOpen((o) => {
      const next = new Set(o);
      if (!next.delete(subject)) next.add(subject);
      return next;
    });

  return (
    <div className="space-y-3">
      {[...bySubject.entries()].map(([subject, items]) => (
        <div key={subject} className="card overflow-hidden">
          <button onClick={() => toggle(subject)} aria-expanded={open.has(subject)} className="flex min-h-13 w-full items-center gap-3 px-4 text-left hover:bg-bg-hover">
            <span className="flex-1 font-semibold">{subject}</span>
            <span className="text-sm text-fg-muted">{items.length} questions</span>
            <ChevronDown className={`size-4 shrink-0 text-fg-muted ${open.has(subject) ? "rotate-180" : ""}`} />
          </button>
          {open.has(subject) && (
            <ul className="divide-y divide-border border-t border-border">
              {items.map((b) => (
                <li key={b.key} className="[contain-intrinsic-size:auto_4rem] [content-visibility:auto]">
                  <Link href={`/interview/explain?key=${b.key}`} prefetch={false} className="flex items-center gap-3 px-4 py-3 hover:bg-bg-subtle">
                    <span className="min-w-0 flex-1">
                      <span className="line-clamp-2">{b.question.replace(/[*`_]/g, "")}</span>
                      <span className="text-sm text-fg-muted">{b.conceptTitle}</span>
                    </span>
                    {b.due && <span className="rounded bg-warning/15 px-1.5 py-0.5 text-xs font-medium text-warning">Due</span>}
                    {b.bestScore != null ? <MasteryPill value={b.bestScore} /> : <span className="text-xs text-fg-faint">new</span>}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      ))}
    </div>
  );
}
