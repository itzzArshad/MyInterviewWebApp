import type { NoteDetail } from "./types";

/** The five questions of a note. Every one is optional; short answers are the point. */
export const PROMPTS = [
  { key: "own", heading: "In my own words", ask: "What is it? Explain it like you would to a friend.", rows: 4 },
  { key: "how", heading: "How it works", ask: "The steps, one per line. Start a line with - for a list.", rows: 4 },
  { key: "example", heading: "Example", ask: "A few lines of code, or something from real life.", rows: 3 },
  { key: "slip", heading: "Where I slip", ask: "What confused you, or what you got wrong.", rows: 2 },
  { key: "remember", heading: "Remember this", ask: "One line you want to see before an interview.", rows: 1 },
] as const;

export type PromptKey = (typeof PROMPTS)[number]["key"];
export type Answers = Record<PromptKey, string>;

/** Notes written before the five questions existed keep their own structure and are edited as one text. */
export type NoteContent = { kind: "answers"; answers: Answers } | { kind: "text"; text: string };

export const emptyAnswers = (): Answers => ({ own: "", how: "", example: "", slip: "", remember: "" });

export function isEmpty(c: NoteContent) {
  return c.kind === "text" ? !c.text.trim() : PROMPTS.every((p) => !c.answers[p.key].trim());
}

/** Calls `visit` for each line with whether it is inside a code fence. */
function eachLine(md: string, visit: (line: string, code: boolean) => void) {
  let fence: string | null = null;
  for (const line of md.split(/\r?\n/)) {
    const f = /^\s*(```|~~~)/.exec(line)?.[1];
    visit(line, fence !== null || !!f);
    if (f) fence = fence === null ? f : fence === f ? null : fence;
  }
}

export function parseContent(body: string): NoteContent {
  const answers = emptyAnswers();
  let current: PromptKey | null = null;
  let foreign = false;
  eachLine(body, (line, code) => {
    const heading = code ? null : /^##\s+(.+?)\s*$/.exec(line)?.[1];
    if (heading) {
      const p = PROMPTS.find((x) => x.heading === heading);
      if (p) current = p.key;
      else foreign = true;
    } else if (current) {
      answers[current] += line + "\n";
    } else if (line.trim()) {
      foreign = true;
    }
  });
  if (foreign) return { kind: "text", text: body };
  PROMPTS.forEach((p) => (answers[p.key] = answers[p.key].trim()));
  return { kind: "answers", answers };
}

/** An unfinished code block must not swallow the next answer. */
function closeFences(text: string) {
  let fence: string | null = null;
  for (const line of text.split("\n")) {
    const f = /^\s*(```|~~~)/.exec(line)?.[1];
    if (f) fence = fence === null ? f : fence === f ? null : fence;
  }
  return fence ? `${text}\n${fence}` : text;
}

/** Headings inside an answer become smaller ones, so they never look like the next question. */
function demote(text: string) {
  const out: string[] = [];
  eachLine(text, (line, code) => out.push(code ? line : line.replace(/^#{1,2}(?=\s)/, "###")));
  return out.join("\n");
}

export function composeBody(c: NoteContent): string {
  if (c.kind === "text") return c.text;
  return PROMPTS.filter((p) => c.answers[p.key].trim())
    .map((p) => `## ${p.heading}\n\n${closeFences(demote(c.answers[p.key].trim()))}`)
    .join("\n\n");
}

/** The file that is saved: front matter plus the body. Tags and an older note's summary are kept. */
export function composeNote(title: string, c: NoteContent, before: NoteDetail | null): string {
  const summary = c.kind === "answers" ? c.answers.remember.trim().split("\n")[0].replace(/^[-*]\s+/, "") : before?.summary;
  const meta = [`title: ${JSON.stringify(title)}`];
  if (summary) meta.push(`summary: ${JSON.stringify(summary)}`);
  if (before?.tags.length) meta.push(`tags: ${JSON.stringify(before.tags)}`);
  return `---\n${meta.join("\n")}\n---\n\n${composeBody(c)}\n`;
}

/** Line breaks you typed stay line breaks when the note is shown. */
export function keepLineBreaks(md: string) {
  const out: string[] = [];
  eachLine(md, (line, code) => out.push(code || !line.trim() || /^\s*([-*+]|\d+\.|#|>|\|)/.test(line) ? line : `${line}  `));
  return out.join("\n");
}
