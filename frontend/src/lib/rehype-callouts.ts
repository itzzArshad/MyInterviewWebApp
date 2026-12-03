/* eslint-disable @typescript-eslint/no-explicit-any */

/**
 * Turns blockquotes that start with a bold label — "> **Tip:** …", "> **Warning:** …" — or a GitHub
 * alert marker — "> [!NOTE]" — into styled callouts (class "callout callout-<kind>").
 * Works on the HTML tree (rehype), so it is shared by the server and client Markdown renderers.
 */
const KINDS: Record<string, string> = {
  note: "note",
  info: "note",
  tip: "tip",
  hint: "tip",
  important: "important",
  key: "important",
  warning: "warning",
  caution: "warning",
  danger: "warning",
};

function textOf(node: any): string {
  if (node.type === "text") return node.value;
  return (node.children ?? []).map(textOf).join("");
}

function mark(blockquote: any, kind: string) {
  const cls = blockquote.properties?.className ?? [];
  blockquote.properties = { ...blockquote.properties, className: [...cls, "callout", `callout-${kind}`] };
}

function visit(node: any) {
  if (node.type === "element" && node.tagName === "blockquote") {
    const p = (node.children ?? []).find((c: any) => c.type === "element");
    if (p && p.tagName === "p") {
      const first = (p.children ?? []).find((c: any) => !(c.type === "text" && !c.value.trim()));
      if (first?.type === "element" && first.tagName === "strong") {
        const kind = KINDS[textOf(first).replace(/[:：]\s*$/, "").trim().toLowerCase()];
        if (kind) {
          mark(node, kind);
          first.properties = { ...first.properties, className: ["callout-label"] };
        }
      } else if (first?.type === "text") {
        const m = /^\s*\[!(\w+)\]\s*/.exec(first.value);
        const kind = m && KINDS[m[1].toLowerCase()];
        if (m && kind) {
          mark(node, kind);
          first.value = first.value.slice(m[0].length);
          p.children.unshift({
            type: "element",
            tagName: "strong",
            properties: { className: ["callout-label"] },
            children: [{ type: "text", value: m[1][0].toUpperCase() + m[1].slice(1).toLowerCase() + ": " }],
          });
        }
      }
    }
  }
  (node.children ?? []).forEach(visit);
}

export function rehypeCallouts() {
  return (tree: any) => visit(tree);
}
