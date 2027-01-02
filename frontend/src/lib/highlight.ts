import "server-only";
import { createHighlighter, type Highlighter, type ShikiTransformer, type ThemeRegistration } from "shiki";

export const SHIKI_THEMES = { light: "academy-light", dark: "academy-dark" } as const;

interface CodeColours { fg: string; comment: string; keyword: string; string: string; fn: string; type: string; number: string }

/** Code colours that belong to the app's own palette (see globals.css). */
function codeTheme(name: string, type: "light" | "dark", c: CodeColours): ThemeRegistration {
  const rule = (foreground: string, ...scope: string[]) => ({ scope, settings: { foreground } });
  return {
    name,
    type,
    fg: c.fg,
    bg: type === "dark" ? "#2c221e" : "#ebedea",
    settings: [
      { settings: { foreground: c.fg } },
      rule(c.keyword, "keyword", "storage", "storage.type.primitive", "variable.language", "constant.language", "entity.name.tag", "punctuation.definition.annotation"),
      rule(c.fg, "keyword.operator", "storage.modifier.import", "storage.modifier.package"),
      rule(c.keyword, "keyword.operator.new", "keyword.operator.instanceof", "keyword.other"),
      rule(c.type, "storage.type.java", "storage.type.generic", "storage.type.annotation", "storage.type.object.array", "entity.name.type", "entity.other.inherited-class", "support.class", "support.type"),
      rule(c.fn, "entity.name.function", "support.function", "support.type.property-name", "entity.name.tag.yaml", "entity.other.attribute-name", "keyword.other.definition.ini"),
      rule(c.string, "string", "markup.inserted"),
      rule(c.number, "constant.numeric", "constant.character.escape", "constant.other", "markup.deleted"),
      rule(c.comment, "comment", "punctuation.definition.comment"),
    ],
  };
}

const THEMES = [
  codeTheme(SHIKI_THEMES.light, "light", { fg: "#181a20", comment: "#595c60", keyword: "#7431b8", string: "#0a6647", fn: "#1c5a9c", type: "#204b6d", number: "#984310" }),
  codeTheme(SHIKI_THEMES.dark, "dark", { fg: "#f4efeb", comment: "#b5a79e", keyword: "#d9a8ff", string: "#8fdba4", fn: "#9cc4ff", type: "#fbcfae", number: "#ffa77f" }),
];

const LANGS = [
  "java", "kotlin", "bash", "shell", "yaml", "json", "sql", "xml", "properties",
  "typescript", "javascript", "tsx", "html", "css", "dockerfile", "http", "python", "diff", "mermaid",
];

let highlighter: Promise<Highlighter> | null = null;

/** One shared Shiki instance per server process (loading grammars is the expensive part). */
export function getHighlighter(): Promise<Highlighter> {
  highlighter ??= createHighlighter({ themes: THEMES, langs: LANGS });
  return highlighter;
}

export function isSupportedLang(lang: string) {
  return LANGS.includes(lang);
}

/** Adds data-language to <pre> so the code block header can show it. */
export const languageLabel: ShikiTransformer = {
  pre(node) {
    node.properties["data-language"] = this.options.lang;
  },
};

/** Highlight a standalone snippet (quiz code) to HTML. */
export async function highlightCode(code: string, lang = "java"): Promise<string> {
  const h = await getHighlighter();
  return h.codeToHtml(code.replace(/\n$/, ""), {
    lang: isSupportedLang(lang) ? lang : "text",
    themes: SHIKI_THEMES,
    transformers: [languageLabel],
  });
}
