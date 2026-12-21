import Link from "next/link";
import type { Metadata } from "next";
import clsx from "clsx";
import { serverApi } from "@/lib/server-api";
import type { PathNode, SubjectNode } from "@/lib/types";
import { Cover } from "@/components/book/Cover";
import { Pattern } from "@/components/book/Pattern";

export const metadata: Metadata = { title: "Learn" };

/** The shelf: one subject at a time, every topic a book. Topics without a lesson are empty outlines you fill in. */
export default async function LearnPage({ searchParams }: { searchParams: Promise<{ subject?: string }> }) {
  const { subject: wanted } = await searchParams;
  const subjects = (await serverApi<PathNode[]>("/learn/tree")).flatMap((p) => p.subjects);
  // Without a choice, open the subject you are working on.
  const current = subjects.find((s) => s.slug === wanted) ?? subjects.find((s) => s.completed < s.published) ?? subjects[0];
  if (!current) return null;

  return (
    <div className="mx-auto max-w-6xl md:px-8 md:pt-8">
      <nav aria-label="Subjects" className="grid grid-cols-2 md:grid-cols-4">
        {subjects.map((s) => (
          <SubjectTab key={s.slug} subject={s} active={s.slug === current.slug} />
        ))}
      </nav>

      <div data-subject={current.slug}>
        <header className="grid bg-book text-book-ink md:grid-cols-[1fr_20rem]">
          <div className="px-5 py-8 md:px-10 md:py-12">
            <h1 className="title">{current.title}</h1>
            {current.description && <p className="mt-4 max-w-lg text-lg">{current.description}</p>}
            <p className="mt-6 font-semibold">
              {current.completed} finished, {current.published - current.completed} ready to read, {current.total - current.published} still to add
            </p>
          </div>
          <Pattern seed={current.slug} family={current.slug} cols={4} rows={3} className="hidden size-full md:block" />
        </header>

        <div className="space-y-14 px-5 py-10 md:px-0 md:py-14">
          {current.chapters.map((c, ci) => (
            <section key={c.slug} id={c.slug} className="scroll-mt-20">
              <h2 className="mb-5 flex items-baseline gap-3 text-2xl md:text-3xl">
                <span className="text-book-text tabular-nums">{ci + 1}</span> {c.title}
              </h2>
              <ul className="grid grid-cols-2 gap-3 min-[30rem]:grid-cols-3 md:grid-cols-5 md:gap-4 lg:grid-cols-6">
                {c.concepts.map((n, i) => (
                  <li key={n.slug}>
                    <Link href={`/learn/${n.slug}`} className="block transition-transform duration-150 hover:-translate-y-1.5">
                      <Cover
                        subject={current.slug}
                        chapter={c.slug}
                        slug={n.slug}
                        title={n.title}
                        label={`${ci + 1}.${i + 1}`}
                        written={n.published}
                        done={n.progress === "COMPLETED"}
                        reading={n.progress === "IN_PROGRESS"}
                        bookmarked={n.bookmarked}
                      />
                      {n.published && (
                        <span className="mt-2 block text-sm text-fg-muted">
                          {n.quizzed ? `Quiz ${n.mastery}%` : `${n.minutes} min`}
                        </span>
                      )}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}

function SubjectTab({ subject: s, active }: { subject: SubjectNode; active: boolean }) {
  return (
    <Link
      href={`/learn?subject=${s.slug}`}
      data-subject={s.slug}
      aria-current={active ? "page" : undefined}
      className={clsx(
        "flex min-w-0 items-center gap-2.5 px-4 py-3 text-sm font-bold md:py-3.5 md:text-base transition-colors md:px-5",
        active ? "bg-book text-book-ink" : "bg-bg-subtle text-fg-muted hover:bg-bg-hover hover:text-fg",
      )}
    >
      {!active && <span className="size-3 shrink-0 bg-book" />}
      <span className="min-w-0 leading-tight">{s.title}</span>
    </Link>
  );
}
