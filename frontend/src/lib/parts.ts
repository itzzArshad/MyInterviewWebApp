export interface LessonPart {
  title: string;
  markdown: string;
  minutes: number;
}

interface Block {
  title: string;
  lines: string[];
  words: number;
}

const MIN_WORDS = 200; // shorter sections are joined with the next one
const MAX_WORDS = 420; // longer sections are split at their sub-headings
const WORDS_PER_MINUTE = 160;

const cleanTitle = (h: string) => h.replace(/^\d+\.\s*/, "").replace(/[*`]/g, "").trim();

/** Splits at headings of the given level, ignoring anything that looks like a heading inside a code fence. */
function splitAt(lines: string[], level: 2 | 3, firstTitle: string): Block[] {
  const heading = new RegExp(`^#{${level}}\\s+(.+?)\\s*#*\\s*$`);
  const blocks: Block[] = [{ title: firstTitle, lines: [], words: 0 }];
  let fence: string | null = null;
  for (const line of lines) {
    const f = /^\s*(```|~~~)/.exec(line);
    if (f) fence = fence === null ? f[1] : fence === f[1] ? null : fence;
    const h = fence === null && !f ? heading.exec(line) : null;
    if (h) blocks.push({ title: cleanTitle(h[1]), lines: [], words: 0 });
    const b = blocks[blocks.length - 1];
    b.lines.push(line);
    b.words += line.split(/\s+/).filter(Boolean).length;
  }
  return blocks.filter((b) => b.words > 0);
}

/** Joins neighbours until each group is big enough to be worth a screen, without exceeding the maximum. */
function join(blocks: Block[]): Block[] {
  const out: Block[] = [];
  for (const b of blocks) {
    const last = out[out.length - 1];
    if (last && last.words < MIN_WORDS && last.words + b.words <= MAX_WORDS) {
      last.lines.push(...b.lines);
      last.words += b.words;
      if (!last.title) last.title = b.title;
    } else {
      out.push({ ...b, lines: [...b.lines] });
    }
  }
  return out;
}

/** The part's title is shown above it, so its own heading would only repeat it. */
function withoutTitle(b: Block): string[] {
  const at = b.lines.findIndex((l) => /^#{2,3}\s/.test(l));
  return at >= 0 && cleanTitle(b.lines[at].replace(/^#+\s+/, "").replace(/\s*#*\s*$/, "")) === b.title ? b.lines.toSpliced(at, 1) : b.lines;
}

/** A lesson as a list of 2–3 minute parts, so there is always a natural place to stop. */
export function lessonParts(markdown: string): LessonPart[] {
  const sections = splitAt(markdown.split(/\r?\n/), 2, "").flatMap((s) => {
    if (s.words <= MAX_WORDS) return [s];
    const pieces = join(splitAt(s.lines, 3, s.title));
    return pieces.map((p, i) => (i === 0 ? { ...p, title: s.title } : p));
  });
  return join(sections).map((b) => ({
    title: b.title || "Introduction",
    markdown: withoutTitle(b).join("\n"),
    minutes: Math.max(1, Math.round(b.words / WORDS_PER_MINUTE)),
  }));
}
