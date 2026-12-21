import { keepLineBreaks, parseContent, PROMPTS } from "@/lib/my-note";
import { Markdown } from "@/components/markdown/Markdown";

/** The answers of a finished note, one question per row, so your eye finds the one you need. */
export function NotePage({ body, summary, withLine = true }: {
  body: string;
  summary: string | null;
  /** false when the line to remember is already shown on the note's cover. */
  withLine?: boolean;
}) {
  const content = parseContent(body);
  if (content.kind === "text") {
    return (
      <>
        {withLine && summary && <p className="note-text mb-6 font-semibold">{summary}</p>}
        <Markdown source={body} note />
      </>
    );
  }
  const { remember, ...rest } = content.answers;
  const answered = PROMPTS.filter((p) => p.key !== "remember" && rest[p.key].trim());
  return (
    <>
      {withLine && remember && <RememberLine text={remember} className="mb-4 bg-book p-5 text-2xl text-book-ink md:p-6" />}
      <div className="divide-y divide-border">
        {answered.map((p) => (
          <section key={p.key} className="py-6 first:pt-2 last:pb-0 md:grid md:grid-cols-[9.5rem_1fr] md:gap-8 md:py-7">
            <h2 className="mb-2 text-lg text-book-text md:mb-0">{p.heading}</h2>
            <Markdown source={keepLineBreaks(rest[p.key as keyof typeof rest])} note />
          </section>
        ))}
      </div>
    </>
  );
}

/** The one line you want in your head when the interview starts. */
export function RememberLine({ text, className }: { text: string; className?: string }) {
  return <p aria-label="Remember this" className={`leading-snug font-bold text-balance whitespace-pre-wrap ${className ?? ""}`}>{text}</p>;
}
