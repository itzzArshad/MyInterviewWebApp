import { keepLineBreaks, parseContent, PROMPTS } from "@/lib/my-note";
import { Markdown } from "@/components/markdown/Markdown";

/** The answers of a finished note, one after the other, like a page. */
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
      {withLine && remember && <RememberLine text={remember} className="mb-7 border-l-2 border-accent-strong pl-4 text-lg" />}
      <div className="space-y-8">
        {answered.map((p) => (
          <section key={p.key}>
            <h2 className="mb-1.5 text-lg">{p.heading}</h2>
            <Markdown source={keepLineBreaks(rest[p.key as keyof typeof rest])} note />
          </section>
        ))}
      </div>
    </>
  );
}

/** The one line you want in your head when the interview starts. */
export function RememberLine({ text, className }: { text: string; className?: string }) {
  return <p aria-label="Remember this" className={`leading-relaxed whitespace-pre-wrap ${className ?? ""}`}>{text}</p>;
}
