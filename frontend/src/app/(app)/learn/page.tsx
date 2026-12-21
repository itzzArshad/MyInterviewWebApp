import Link from "next/link";
import type { Metadata } from "next";
import clsx from "clsx";
import { Bookmark, ChevronRight, Clock } from "lucide-react";
import { serverApi } from "@/lib/server-api";
import type { PathNode } from "@/lib/types";
import { DifficultyBadge, MasteryPill, ProgressBar, StatusIcon } from "@/components/learn/badges";

export const metadata: Metadata = { title: "Learn" };

export default async function LearnPage({ searchParams }: { searchParams: Promise<{ subject?: string }> }) {
  const { subject: filter } = await searchParams;
  const tree = await serverApi<PathNode[]>("/learn/tree");
  const allSubjects = tree.flatMap((p) => p.subjects);
  const subjects = filter ? allSubjects.filter((s) => s.slug === filter) : allSubjects;

  const ready = allSubjects
    .flatMap((s) => s.chapters.flatMap((c) => c.concepts))
    .filter((n) => n.published && n.progress !== "COMPLETED")
    .sort((a, b) => Number(b.progress === "IN_PROGRESS") - Number(a.progress === "IN_PROGRESS"))
    .slice(0, 6);

  const published = allSubjects.reduce((n, s) => n + s.published, 0);
  const completed = allSubjects.reduce((n, s) => n + s.completed, 0);
  const total = allSubjects.reduce((n, s) => n + s.total, 0);

  return (
    <div className="mx-auto max-w-4xl px-5 py-8 md:px-12 md:py-12">
      <h1 className="text-3xl font-bold md:text-4xl">Learn</h1>
      <p className="mt-1 text-fg-muted">{tree[0]?.description}</p>
      <p className="mt-3 text-sm text-fg-faint">
        {completed} of {published} lessons completed · {total - published} more planned
      </p>

      {ready.length > 0 && !filter && (
        <section className="mt-6">
          <h2 className="mb-3 text-xl font-semibold">Ready to study</h2>
          <ul className="grid gap-3 sm:grid-cols-2">
            {ready.map((n) => (
              <li key={n.slug}>
                <Link href={`/learn/${n.slug}`} className="card flex h-full items-center gap-3 p-4 transition hover:border-accent">
                  <StatusIcon status={n.progress} published />
                  <span className="min-w-0 flex-1">
                    <span className="block font-medium">{n.title}</span>
                    <span className="text-sm text-fg-muted">{n.progress === "IN_PROGRESS" ? "In progress" : `${n.minutes} min, in short parts`}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Subject filter */}
      <nav aria-label="Subjects" className="-mx-1 mt-6 flex gap-1 overflow-x-auto pb-1">
        <FilterTab href="/learn" active={!filter} label="All" />
        {allSubjects.map((s) => (
          <FilterTab key={s.slug} href={`/learn?subject=${s.slug}`} active={filter === s.slug} label={s.title} />
        ))}
      </nav>

      <div className="mt-8 space-y-14">
        {subjects.map((s) => {
          const pct = s.published ? Math.round((s.completed / s.published) * 100) : 0;
          return (
            <section key={s.slug} id={s.slug} className="scroll-mt-16">
              <div className="flex flex-wrap items-end justify-between gap-2">
                <div>
                  <h2 className="text-xl font-semibold tracking-tight">{s.title}</h2>
                  {s.description && <p className="mt-0.5 text-sm text-fg-muted">{s.description}</p>}
                </div>
                <span className="text-xs text-fg-faint">
                  {s.completed}/{s.published} done · {s.total} topics
                </span>
              </div>
              <ProgressBar value={pct} className="mt-3" />

              <div className="mt-5 space-y-3">
                {s.chapters.map((c, ci) => (
                  <details key={c.slug} open={c.concepts.some((n) => n.published)} className="group">
                    <summary className="mb-1.5 flex items-center gap-2 py-1 font-semibold">
                      <ChevronRight className="size-4 shrink-0 text-fg-muted transition-transform group-open:rotate-90" />
                      <span className="flex-1">{ci + 1}. {c.title}</span>
                      <span className="text-sm font-normal text-fg-muted">{c.concepts.filter((n) => n.published).length}/{c.concepts.length}</span>
                    </summary>
                    <ul className="card divide-y divide-border overflow-hidden">
                      {c.concepts.map((n) => (
                        <li key={n.slug}>
                          <Link
                            href={`/learn/${n.slug}`}
                            className={clsx(
                              "flex items-center gap-3 px-3 py-2.5 text-sm transition hover:bg-bg-subtle",
                              !n.published && "text-fg-faint",
                            )}
                          >
                            <StatusIcon status={n.progress} published={n.published} />
                            <span className="min-w-0 flex-1 truncate">{n.title}</span>
                            {n.bookmarked && <Bookmark className="size-3.5 shrink-0 fill-current text-warning" aria-label="Bookmarked" />}
                            {n.published ? (
                              <>
                                {n.quizzed && <MasteryPill value={n.mastery} />}
                                <DifficultyBadge value={n.difficulty} className="hidden sm:inline-flex" />
                                <span className="hidden w-14 items-center justify-end gap-1 text-xs text-fg-faint sm:flex">
                                  <Clock className="size-3" />
                                  {n.minutes}m
                                </span>
                              </>
                            ) : (
                              <span className="text-[11px]">Planned</span>
                            )}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </details>
                ))}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}

function FilterTab({ href, active, label }: { href: string; active: boolean; label: string }) {
  return (
    <Link
      href={href}
      className={clsx(
        "shrink-0 rounded-lg px-3 py-1.5 text-sm whitespace-nowrap transition",
        active ? "bg-fg text-bg" : "text-fg-muted hover:bg-bg-hover hover:text-fg",
      )}
    >
      {label}
    </Link>
  );
}
