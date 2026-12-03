import type { NoteFolder } from "@/lib/types";

export interface FolderNode extends NoteFolder {
  depth: number;
  children: FolderNode[];
  /** notes in this folder and every sub-folder */
  totalCount: number;
}

/** Builds the nested tree (alphabetical within each level). */
export function buildTree(folders: NoteFolder[]): FolderNode[] {
  const nodes = new Map<number, FolderNode>(folders.map((f) => [f.id, { ...f, depth: 0, children: [], totalCount: f.noteCount }]));
  const roots: FolderNode[] = [];
  for (const n of nodes.values()) {
    const parent = n.parentId != null ? nodes.get(n.parentId) : undefined;
    if (parent) parent.children.push(n);
    else roots.push(n);
  }
  const finish = (list: FolderNode[], depth: number): number =>
    list
      .sort((a, b) => a.name.localeCompare(b.name))
      .reduce((sum, n) => {
        n.depth = depth;
        n.totalCount = n.noteCount + finish(n.children, depth + 1);
        return sum + n.totalCount;
      }, 0);
  finish(roots, 0);
  return roots;
}

/** Depth-first list, for <select> options with indentation. */
export function flatten(tree: FolderNode[]): FolderNode[] {
  return tree.flatMap((n) => [n, ...flatten(n.children)]);
}

/** Ids of a folder and all its descendants (a folder can't be moved into these). */
export function subtreeIds(tree: FolderNode[], id: number): Set<number> {
  const out = new Set<number>();
  const walk = (n: FolderNode, inside: boolean) => {
    const now = inside || n.id === id;
    if (now) out.add(n.id);
    n.children.forEach((c) => walk(c, now));
  };
  tree.forEach((n) => walk(n, false));
  return out;
}
