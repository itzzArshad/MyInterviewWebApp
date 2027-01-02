"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import clsx from "clsx";
import { Bookmark, ChevronDown } from "lucide-react";
import type { PathNode } from "@/lib/types";
import { LinkPending } from "@/components/LinkPending";
import { ProgressBar, StatusIcon } from "./badges";
import { ScrollToCurrent } from "./ScrollToCurrent";

/** One subject at a time: its chapters in study order. Every subject is already here, so switching needs no server. */
export function SubjectTopics({ subjects }: { subjects: PathNode["subjects"] }) {
  const wanted = useSearchParams().get("subject");
  // Without a choice, open the subject you are working on.
  const current = subjects.find((s) => s.slug === wanted) ?? subjects.find((s) => s.completed < s.published) ?? subjects[0];
  if (!current) return null;

  const show = (e: React.MouseEvent, slug: string) => {
    if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return; // open in a new tab as usual
    e.preventDefault();
    if (slug !== current.slug) window.history.pushState(null, "", `/learn?subject=${slug}`);
  };

  return (
    <>
      <nav aria-label="Subjects" className="-mx-4 mt-4 flex overflow-x-auto border-b border-border px-1 [scrollbar-width:none] md:mx-0 md:px-0">
        {subjects.map((s) => (
          <Link
            key={s.slug}
            href={`/learn?subject=${s.slug}`}
            prefetch={false}
            onClick={(e) => show(e, s.slug)}
            aria-current={s.slug === current.slug ? "page" : undefined}
            className={clsx("-mb-px border-b-2 px-3 py-2.5 text-sm whitespace-nowrap", s.slug === current.slug ? "border-accent-strong font-medium text-fg" : "border-transparent text-fg-muted hover:text-fg")}
          >
            {s.title}
          </Link>
        ))}
        <ScrollToCurrent current={current.slug} />
      </nav>
      <p className="mt-5 text-sm text-fg-muted">{current.completed} of {current.total} topics finished</p>
      <ProgressBar value={current.total ? (current.completed / current.total) * 100 : 0} className="mt-2.5" />

      <div key={current.slug} className="mt-3">
        {current.chapters.map((c, ci) => {
          const done = c.concepts.filter((n) => n.progress === "COMPLETED").length;
          return (
            <details key={c.slug} id={c.slug} open={ci === 0 || c.concepts.some((n) => n.published)} className="group scroll-mt-20">
              <summary className="flex min-h-14 items-end gap-2 pb-2.5 text-[0.8125rem] font-medium text-fg-muted hover:text-fg">
                <h3 className="flex-1">{c.title}</h3>
                <span className="font-normal">{done} of {c.concepts.length}</span>
                <ChevronDown className="size-4 shrink-0 transition-transform group-open:rotate-180" />
              </summary>
              <ul className="card overflow-hidden">
                {c.concepts.map((n) => (
                  <li key={n.slug} id={`topic-${n.slug}`} className="group/row scroll-mt-40">
                    <Link href={`/learn/${n.slug}`} className="flex items-center gap-3.5 pl-4 hover:bg-bg-hover">
                      <StatusIcon status={n.progress} published={n.published} />
                      <span className="flex min-h-13 min-w-0 flex-1 items-center gap-3 border-b border-border py-2 pr-4 group-last/row:border-b-0">
                        <span className={clsx("min-w-0 flex-1", !n.published && "text-fg-muted")}>{n.title}</span>
                        <LinkPending />
                        {n.bookmarked && <Bookmark className="size-4 shrink-0 fill-current text-accent" aria-label="Bookmarked" />}
                        <span className="shrink-0 text-sm text-fg-muted">
                          {!n.published ? "Add lesson" : n.progress === "COMPLETED" ? "Finished" : n.progress === "IN_PROGRESS" ? "In progress" : `${n.minutes} min`}
                        </span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </details>
          );
        })}
      </div>
    </>
  );
}
