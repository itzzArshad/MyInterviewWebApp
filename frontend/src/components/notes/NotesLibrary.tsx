"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import clsx from "clsx";
import { ChevronRight, Folder, FolderOpen, FolderPlus, Loader2, MoreHorizontal, NotebookPen, Pin, Search } from "lucide-react";
import { api } from "@/lib/api";
import type { NoteSummary, NoteTree, PathNode } from "@/lib/types";
import { buildTree, type FolderNode } from "./folders";
import { FolderPicker } from "./FolderPicker";

type View = { folder: number | null; filter: string | null; tag: string | null; subject: string | null; q: string };

/** What was loaded last, so coming back is instant. Refreshed in the background. */
let last: { key: string; tree: NoteTree; notes: NoteSummary[]; paths: PathNode[] } | null = null;

export function NotesLibrary() {
  const params = useSearchParams();
  const view: View = {
    folder: params.get("folder") ? Number(params.get("folder")) : null,
    filter: params.get("filter"),
    tag: params.get("tag"),
    subject: params.get("subject"),
    q: params.get("q") ?? "",
  };
  // What the server filters by. The subject is picked out here, without asking again.
  const asked = new URLSearchParams();
  if (view.folder != null) asked.set("folder", String(view.folder));
  if (view.filter) asked.set("filter", view.filter);
  if (view.tag) asked.set("tag", view.tag);
  if (view.q) asked.set("q", view.q);
  const query = asked.toString();
  const latest = useRef(query);
  const [tree, setTree] = useState<NoteTree | null>(last?.tree ?? null);
  const [notes, setNotes] = useState<NoteSummary[] | null>(last?.key === query ? last.notes : null);
  const [paths, setPaths] = useState<PathNode[]>(last?.paths ?? []);
  const [search, setSearch] = useState(view.q);
  const [movingFolder, setMovingFolder] = useState<FolderNode | null>(null);
  const [error, setError] = useState<string | null>(null);

  const go = useCallback(
    (next: Partial<View>) => {
      const v = { ...view, ...next };
      const sp = new URLSearchParams();
      if (v.folder != null) sp.set("folder", String(v.folder));
      if (v.filter) sp.set("filter", v.filter);
      if (v.tag) sp.set("tag", v.tag);
      if (v.subject) sp.set("subject", v.subject);
      if (v.q) sp.set("q", v.q);
      window.history.replaceState(null, "", `/notes${sp.size ? `?${sp}` : ""}`); // no trip to the server
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [params],
  );

  const load = useCallback(async () => {
    latest.current = query;
    try {
      const [t, n, p] = await Promise.all([api<NoteTree>("/notes/tree"), api<NoteSummary[]>(`/notes?${query}`), api<PathNode[]>("/learn/tree")]);
      if (latest.current !== query) return; // another filter was chosen meanwhile
      last = { key: query, tree: t, notes: n, paths: p };
      setPaths(p);
      setTree(t);
      setNotes(n);
    } catch (e) {
      setError((e as Error).message);
    }
  }, [query]);

  useEffect(() => {
    load();
  }, [load]);

  // debounce search into the URL
  useEffect(() => {
    if (search === view.q) return;
    const t = setTimeout(() => go({ q: search }), 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  const subjects = useMemo(() => paths.flatMap((p) => p.subjects), [paths]);
  const course = useMemo(() => {
    const m = new Map<string, Place>();
    subjects.forEach((s) => s.chapters.forEach((c) => c.concepts.forEach((n) => m.set(n.slug, { subject: s.slug, chapter: c.slug, chapterTitle: c.title, order: m.size }))));
    return m;
  }, [subjects]);

  const roots = useMemo(() => (tree ? buildTree(tree.folders) : []), [tree]);
  const byId = useMemo(() => {
    const m = new Map<number, FolderNode>();
    const walk = (ns: FolderNode[]) => ns.forEach((n) => (m.set(n.id, n), walk(n.children)));
    walk(roots);
    return m;
  }, [roots]);
  const currentFolder = view.folder != null ? byId.get(view.folder) : undefined;

  async function newFolder(parentId: number | null) {
    const name = prompt(parentId ? "New sub-folder name" : "New folder name");
    if (!name?.trim()) return;
    await api("/notes/folders", { method: "POST", body: JSON.stringify({ name: name.trim(), parentId }) });
    load();
  }
  async function renameFolder(f: FolderNode) {
    const name = prompt("Rename folder", f.name);
    if (!name?.trim() || name.trim() === f.name) return;
    await api(`/notes/folders/${f.id}`, { method: "PATCH", body: JSON.stringify({ name: name.trim() }) });
    load();
  }
  async function deleteFolder(f: FolderNode) {
    if (!confirm(`Delete the folder "${f.name}"?\n\nNotes and sub-folders inside it are NOT deleted — they move up one level.`)) return;
    await api(`/notes/folders/${f.id}`, { method: "DELETE" });
    if (view.folder === f.id) go({ folder: f.parentId });
    else load();
  }

  if (error) {
    return (
      <div className="card p-6">
        <p className="font-semibold">Your notes could not be loaded</p>
        <p className="mt-1 text-sm text-fg-muted">{error}</p>
        <button onClick={() => { setError(null); load(); }} className="btn-primary mt-4">Try again</button>
      </div>
    );
  }
  if (!tree || !notes) return <div className="flex justify-center py-24 text-fg-muted"><Loader2 className="size-6 animate-spin" /></div>;

  const inSubject = (n: NoteSummary) => (n.conceptSlug ? course.get(n.conceptSlug)?.subject : undefined);
  const shown = view.subject ? notes.filter((n) => inSubject(n) === view.subject) : notes;
  const groups = groupBySubject(shown, course, new Map(subjects.map((s) => [s.slug, s.title])));
  const place = (n: NoteSummary) => (n.conceptSlug ? course.get(n.conceptSlug) : undefined);
  const heading = currentFolder?.name ?? (view.filter === "pinned" ? "Pinned" : view.tag ? `#${view.tag}` : subjects.find((s) => s.slug === view.subject)?.title);
  const newHref = `/notes/new${view.folder != null ? `?folder=${view.folder}` : ""}`;
  const clear = { folder: null, filter: null, tag: null, subject: null };

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-5">
        <div>
          <h1 className="title">Notes</h1>
          <p className="mt-1 max-w-prose text-fg-muted">What you understood, in your own words.</p>
        </div>
        <Link href={newHref} className="btn-primary"><NotebookPen className="size-5" /> Write a note</Link>
      </div>

      <label className="field mt-8 flex items-center gap-3 focus-within:outline-2 focus-within:-outline-offset-1 focus-within:outline-fg">
        <Search className="size-5 shrink-0 text-fg-muted" />
        <span className="sr-only">Search your notes</span>
        <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search everything you wrote" className="min-w-0 flex-1 bg-transparent outline-none" />
      </label>

      <div className="mt-8 grid gap-x-12 gap-y-6 md:grid-cols-[13rem_1fr]">
        {/* ------------------------------------------------ contents */}
        <aside className="min-w-0 md:sticky md:top-24 md:self-start">
          <nav aria-label="Filter notes" className="-mx-1 flex gap-1 overflow-x-auto px-1 [scrollbar-width:none] max-md:[&_button]:w-auto max-md:[&_button]:shrink-0 md:flex-col">
            <SideItem label="All notes" count={tree.total} active={!view.folder && !view.filter && !view.tag && !view.subject} onClick={() => go(clear)} />
            {tree.pinned > 0 && <SideItem label="Pinned" count={tree.pinned} active={view.filter === "pinned"} onClick={() => go({ ...clear, filter: "pinned" })} />}
            {subjects.map((s) => (
              <SideItem key={s.slug} label={s.title} active={view.subject === s.slug} onClick={() => go({ ...clear, subject: s.slug })} />
            ))}
          </nav>

          <section className="mt-4 md:mt-6">
            <div className="flex items-center justify-between px-2.5">
              <h2 className="text-sm font-semibold tracking-normal text-fg-muted">Folders</h2>
              <button onClick={() => newFolder(null)} aria-label="New folder" title="New folder" className="flex size-8 items-center justify-center rounded-lg text-fg-muted hover:bg-bg-hover hover:text-fg">
                <FolderPlus className="size-4" />
              </button>
            </div>
            {roots.length === 0 && <p className="px-2.5 text-sm text-fg-faint">Topic notes sort themselves. Add folders for anything else.</p>}
            <ul className="space-y-0.5">
              {roots.map((f) => (
                <FolderRow key={f.id} node={f} active={view.folder} ancestors={pathIds(currentFolder, byId)}
                  onOpen={(id) => go({ ...clear, folder: id })}
                  onNew={newFolder} onRename={renameFolder} onDelete={deleteFolder} onMove={setMovingFolder} />
              ))}
            </ul>
          </section>

          {tree.tags.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-1.5 px-2.5">
              {tree.tags.map((t) => (
                <button key={t.tag} onClick={() => go({ ...clear, tag: view.tag === t.tag ? null : t.tag })} aria-pressed={view.tag === t.tag}
                  className={clsx("rounded px-1.5 py-0.5 text-sm", view.tag === t.tag ? "bg-accent-strong text-on-strong" : "bg-bg-hover text-fg-muted hover:text-fg")}>
                  #{t.tag}
                </button>
              ))}
            </div>
          )}
        </aside>

        {/* ------------------------------------------------ notes */}
        <section className="min-w-0">
          {heading && <h2 className="mb-4 text-xl">{heading}</h2>}
          {currentFolder && currentFolder.children.length > 0 && !view.q && (
            <div className="mb-6 flex flex-wrap gap-2">
              {currentFolder.children.map((c) => (
                <button key={c.id} onClick={() => go({ ...clear, folder: c.id })} className="btn-secondary btn-sm"><Folder className="size-4" /> {c.name}</button>
              ))}
            </div>
          )}

          {shown.length === 0 && (
            <div className="card p-6">
              <p className="font-semibold">{view.q ? "Nothing you wrote matches that" : tree.total === 0 ? "Your notebook is empty" : "Nothing here yet"}</p>
              <p className="mt-1.5 max-w-prose text-fg-muted">
                {view.q ? "Try one word from the note." : "Open a lesson and press Write a note. Two honest sentences are enough: you can add to them each time you come back."}
              </p>
              {!view.q && <Link href="/learn" className="btn-secondary mt-5">Open a lesson</Link>}
            </div>
          )}

          <div className="space-y-10">
            {groups.map((g) => (
              <div key={g.key}>
                {groups.length > 1 && <h3 className="mb-3 font-semibold">{g.title}</h3>}
                <ul className="grid gap-3 sm:grid-cols-2">
                  {g.notes.map((n) => (
                    <li key={n.id}>
                      <Link href={`/notes/${n.id}`} className="card flex h-full min-h-36 flex-col p-5 transition-colors hover:border-accent">
                        {place(n) && <span className="text-sm text-fg-muted">{place(n)!.chapterTitle}</span>}
                        <span className="flex items-start gap-2 mt-0.5 text-lg leading-snug font-semibold">
                          <span className="min-w-0 flex-1">{n.title}</span>
                          {n.pinned && <Pin className="size-4 shrink-0 fill-current" aria-label="Pinned" />}
                        </span>
                        {n.summary ? <span className="mt-2 line-clamp-4 leading-relaxed text-fg-muted">{n.summary}</span> : <span className="mt-2 text-fg-muted">No line to remember yet</span>}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>
      </div>

      {movingFolder && (
        <FolderPicker
          folders={tree.folders}
          current={movingFolder.parentId}
          exclude={movingFolder.id}
          title={`Move "${movingFolder.name}" to…`}
          onPick={async (parentId) => {
            await api(`/notes/folders/${movingFolder.id}/move`, { method: "POST", body: JSON.stringify({ parentId }) });
            load();
          }}
          onClose={() => setMovingFolder(null)}
        />
      )}
    </>
  );
}

interface Place {
  subject: string;
  chapter: string;
  chapterTitle: string;
  order: number;
}

/** Topic notes in the order of the course, one group per subject; everything else last. */
function groupBySubject(notes: NoteSummary[], course: Map<string, Place>, titles: Map<string, string>) {
  const groups = new Map<string, { key: string; title: string; subject: string; notes: NoteSummary[] }>();
  const at = (n: NoteSummary) => (n.conceptSlug ? course.get(n.conceptSlug) : undefined);
  for (const n of [...notes].sort((a, b) => (at(a)?.order ?? 1e9) - (at(b)?.order ?? 1e9))) {
    const key = at(n)?.subject ?? "none";
    if (!groups.has(key)) groups.set(key, { key, title: titles.get(key) ?? "Other notes", subject: key, notes: [] });
    groups.get(key)!.notes.push(n);
  }
  return [...groups.values()];
}

function pathIds(f: FolderNode | undefined, byId: Map<number, FolderNode>): Set<number> {
  const out = new Set<number>();
  for (let n = f; n; n = n.parentId != null ? byId.get(n.parentId) : undefined) out.add(n.id);
  return out;
}

function SideItem({ label, count, active, onClick }: { label: string; count?: number; active: boolean; onClick: () => void }) {
  return (
    <button onClick={onClick} aria-pressed={active}
      className={clsx("flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left", active ? "bg-bg-hover font-medium text-fg" : "text-fg-muted hover:bg-bg-hover hover:text-fg")}>
      <span className="flex-1 truncate">{label}</span>
      {count !== undefined && <span className="text-sm tabular-nums opacity-75">{count}</span>}
    </button>
  );
}

function FolderRow({
  node, active, ancestors, onOpen, onNew, onRename, onDelete, onMove,
}: {
  node: FolderNode;
  active: number | null;
  ancestors: Set<number>;
  onOpen: (id: number) => void;
  onNew: (parentId: number) => void;
  onRename: (f: FolderNode) => void;
  onDelete: (f: FolderNode) => void;
  onMove: (f: FolderNode) => void;
}) {
  const [open, setOpen] = useState(ancestors.has(node.id));
  const [menu, setMenu] = useState(false);
  useEffect(() => {
    if (ancestors.has(node.id)) setOpen(true);
  }, [ancestors, node.id]);
  const isActive = active === node.id;

  return (
    <li>
      <div className={clsx("group relative flex items-center rounded-lg", isActive ? "bg-bg-hover font-medium" : "hover:bg-bg-hover")} style={{ paddingLeft: `${node.depth * 0.75}rem` }}>
        <button onClick={() => setOpen((o) => !o)} aria-label={open ? "Collapse" : "Expand"}
          className={clsx("flex size-6 shrink-0 items-center justify-center text-fg-faint", node.children.length === 0 && "invisible")}>
          <ChevronRight className={clsx("size-3.5 transition-transform", open && "rotate-90")} />
        </button>
        <button onClick={() => onOpen(node.id)} className="flex min-w-0 flex-1 items-center gap-2 py-1.5 text-left">
          {isActive || open ? <FolderOpen className="size-4 shrink-0 text-fg-faint" /> : <Folder className="size-4 shrink-0 text-fg-faint" />}
          <span className="truncate">{node.name}</span>
        </button>
        <span className="pr-1 text-xs text-fg-faint group-hover:hidden">{node.totalCount || ""}</span>
        <button onClick={() => setMenu((m) => !m)} aria-label="Folder actions"
          className="hidden size-6 items-center justify-center rounded text-fg-faint group-hover:flex hover:bg-border hover:text-fg max-md:flex">
          <MoreHorizontal className="size-4" />
        </button>
        {menu && (
          <div onMouseLeave={() => setMenu(false)} className="absolute top-8 right-0 z-20 w-44 rounded-lg border border-border bg-bg-elevated p-1 text-sm shadow-lg">
            {[
              ["New sub-folder", () => onNew(node.id)],
              ["Rename", () => onRename(node)],
              ["Move to…", () => onMove(node)],
              ["Delete folder", () => onDelete(node)],
            ].map(([label, fn]) => (
              <button key={label as string} onClick={() => { setMenu(false); (fn as () => void)(); }}
                className={clsx("block w-full rounded px-2.5 py-1.5 text-left hover:bg-bg-hover", label === "Delete folder" && "text-danger")}>
                {label as string}
              </button>
            ))}
          </div>
        )}
      </div>
      {open && node.children.length > 0 && (
        <ul className="space-y-0.5">
          {node.children.map((c) => (
            <FolderRow key={c.id} node={c} active={active} ancestors={ancestors} onOpen={onOpen} onNew={onNew} onRename={onRename} onDelete={onDelete} onMove={onMove} />
          ))}
        </ul>
      )}
    </li>
  );
}
