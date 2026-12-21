"use client";

import Link from "next/link";
import { useState } from "react";
import { Search } from "lucide-react";
import type { SubjectNode } from "@/lib/types";

/** Which topic is the note about? Topics you have studied come first. */
export function TopicPicker({ subjects, freeHref }: { subjects: SubjectNode[]; freeHref: string }) {
  const [q, setQ] = useState("");
  const topics = subjects.flatMap((s) => s.chapters.flatMap((c) => c.concepts.map((n) => ({ ...n, subject: s.slug, chapter: c.title }))));
  const query = q.trim().toLowerCase();
  const studied = topics.filter((t) => t.progress !== "NOT_STARTED");
  const shown = query ? topics.filter((t) => `${t.title} ${t.chapter}`.toLowerCase().includes(query)) : studied.length > 0 ? studied : topics.filter((t) => t.published);

  return (
    <div className="mx-auto max-w-2xl px-5 py-8 md:py-14">
      <h1 className="text-4xl leading-none md:text-5xl">What is it about?</h1>
      <label className="field mt-7 flex items-center gap-3 focus-within:outline-2 focus-within:-outline-offset-1 focus-within:outline-fg">
        <Search className="size-5 shrink-0 text-fg-muted" />
        <span className="sr-only">Find a topic</span>
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Find a topic" className="min-w-0 flex-1 bg-transparent outline-none" />
      </label>
      <p className="mt-6 mb-2 text-sm text-fg-muted">{query ? `${shown.length} topic${shown.length === 1 ? "" : "s"}` : studied.length > 0 ? "Topics you have studied" : "Topics with a lesson"}</p>
      <ul className="divide-y divide-border border-y border-border">
        {shown.slice(0, 40).map((t) => (
          <li key={t.slug} data-subject={t.subject}>
            <Link href={`/notes/new?concept=${t.slug}`} className="flex items-center gap-3 px-1 py-3 hover:bg-bg-hover">
              <span className="size-3.5 shrink-0 bg-book" />
              <span className="flex-1 font-semibold">{t.title}</span>
              <span className="text-sm text-fg-muted max-sm:hidden">{t.chapter}</span>
            </Link>
          </li>
        ))}
      </ul>
      <p className="mt-6 text-fg-muted">
        Not in the course? <Link href={freeHref} className="font-semibold text-fg underline underline-offset-4">Write a note with your own title</Link>
      </p>
    </div>
  );
}
