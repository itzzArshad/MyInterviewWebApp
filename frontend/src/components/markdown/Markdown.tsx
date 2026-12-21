import { MarkdownAsync, type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeSlug from "rehype-slug";
import { rehypeCallouts } from "@/lib/rehype-callouts";
import rehypeShikiFromHighlighter from "@shikijs/rehype/core";
import { getHighlighter, languageLabel, SHIKI_THEMES } from "@/lib/highlight";
import { CodeBlock } from "./CodeBlock";

const components: Components = {
  // drop the hast `node` prop so it isn't serialised into the client component
  pre: ({ node: _node, ...props }) => <CodeBlock {...props} />,
  table: ({ node: _node, ...props }) => (
    <div className="table-wrap">
      <table {...props} />
    </div>
  ),
  a: ({ node: _node, href, ...props }) => {
    const external = href?.startsWith("http");
    return <a href={href} {...props} {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})} />;
  },
};

/**
 * Server-rendered Markdown: GitHub-flavoured (tables, task lists, strikethrough),
 * heading anchors, and Shiki syntax highlighting with light + dark themes.
 * Shared by lessons and notes; `note` sets your own notes in the notes face.
 */
export async function Markdown({ source, note = false }: { source: string; note?: boolean }) {
  const highlighter = await getHighlighter();
  return (
    <div className={note ? "md md-note min-w-0" : "md"}>
      <MarkdownAsync
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[
          rehypeSlug,
          rehypeCallouts,
          [
            rehypeShikiFromHighlighter,
            highlighter,
            {
              themes: SHIKI_THEMES,
              defaultLanguage: "text",
              fallbackLanguage: "text",
              transformers: [languageLabel],
            },
          ],
        ]}
        components={components}
      >
        {source}
      </MarkdownAsync>
    </div>
  );
}
