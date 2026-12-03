"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import clsx from "clsx";
import {
  ChevronRight, Folder, FolderOpen, FolderPlus, Hash, Inbox, Library, Loader2, MoreHorizontal, Pin, Plus, Search, Star,
} from "lucide-react";
import { api } from "@/lib/api";
import type { NoteSummary, NoteTree } from "@/lib/types";
import { buildTree, type FolderNode } from "./folders";
import { FolderPicker } from "./FolderPicker";

type View = { folder: number | null; filter: string | null; tag: string | null; q: string };

export function NotesLibrary() {
  const router = useRouter();
  const params = useSearchParams();
  const view: View = {
    folder: params.get("folder") ? Number(params.get("folder")) : null,
    filter: params.get("filter"),
    tag: params.get("tag"),
    q: params.get("q") ?? "",
  };
  const [tree, setTree] = useState<NoteTree | null>(null);
  const [notes, setNotes] = useState<NoteSummary[] | null>(null);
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
      if (v.q) sp.set("q", v.q);
      router.replace(`/notes${sp.size ? `?${sp}` : ""}`);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [router, params],
  );

  const load = useCallback(async () => {
    try {
      const sp = new URLSearchParams();
      if (view.folder != null) sp.set("folder", String(view.folder));
      if (view.filter) sp.set("filter", view.filter);
      if (view.tag) sp.set("tag", view.tag);
      if (view.q) sp.set("q", view.q);
      const [t, n] = await Promise.all([api<NoteTree>("/notes/tree"), api<NoteSummary[]>(`/notes?${sp}`)]);
      setTree(t);
      setNotes(n);
    } catch (e) {
      setError((e as Error).message);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params]);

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

  if (error) return <p className="text-sm text-danger">{error}</p>;
  if (!tree || !notes) return <div className="flex justify-center py-24 text-fg-faint"><Loader2 className="size-5 animate-spin" /></div>;

  const heading = currentFolder?.name ?? (view.filter === "pinned" ? "Pinned" : view.filter === "favorites" ? "Favourites"
    : view.filter === "unfiled" ? "Unfiled" : view.tag ? `#${view.tag}` : "All notes");
  const newHref = `/notes/new${view.folder != null ? `?folder=${view.folder}` : ""}`;

  return (
    <div className="grid gap-8 md:grid-cols-[230px_1fr]">
      {/* ------------------------------------------------ sidebar */}
      <aside className="text-sm md:sticky md:top-20 md:self-start">
        <details className="group md:open" open>
          <summary className="mb-2 cursor-pointer list-none text-xs font-semibold tracking-wide text-fg-faint uppercase md:hidden">
            Folders & filters
          </summary>
          <nav className="space-y-0.5">
            <SideItem icon={Library} label="All notes" count={tree.total} active={!view.folder && !view.filter && !view.tag} onClick={() => go({ folder: null, filter: null, tag: null })} />
            <SideItem icon={Pin} label="Pinned" count={tree.pinned} active={view.filter === "pinned"} onClick={() => go({ folder: null, filter: "pinned", tag: null })} />
            <SideItem icon={Star} label="Favourites" count={tree.favorites} active={view.filter === "favorites"} onClick={() => go({ folder: null, filter: "favorites", tag: null })} />
            <SideItem icon={Inbox} label="Unfiled" count={tree.unfiled} active={view.filter === "unfiled"} onClick={() => go({ folder: null, filter: "unfiled", tag: null })} />
          </nav>

          <div className="mt-5 mb-1 flex items-center justify-between">
            <span className="text-xs font-semibold tracking-wide text-fg-faint uppercase">Folders</span>
            <button onClick={() => newFolder(null)} aria-label="New folder" className="rounded p-1 text-fg-faint hover:bg-bg-hover hover:text-fg">
              <FolderPlus className="size-4" />
            </button>
          </div>
          {roots.length === 0 && <p className="px-2 text-xs text-fg-faint">No folders yet.</p>}
          <ul className="space-y-0.5">
            {roots.map((f) => (
              <FolderRow key={f.id} node={f} active={view.folder} ancestors={pathIds(currentFolder, byId)}
                onOpen={(id) => go({ folder: id, filter: null, tag: null })}
                onNew={newFolder} onRename={renameFolder} onDelete={deleteFolder} onMove={setMovingFolder} />
            ))}
          </ul>

          {tree.tags.length > 0 && (
            <>
              <p className="mt-5 mb-1.5 text-xs font-semibold tracking-wide text-fg-faint uppercase">Tags</p>
              <div className="flex flex-wrap gap-1.5">
                {tree.tags.map((t) => (
                  <button key={t.tag} onClick={() => go({ folder: null, filter: null, tag: view.tag === t.tag ? null : t.tag })}
                    className={clsx("rounded-full border px-2 py-0.5 text-xs", view.tag === t.tag ? "border-accent bg-accent-soft text-accent" : "border-border text-fg-muted hover:bg-bg-hover")}>
                    #{t.tag} <span className="text-fg-faint">{t.count}</span>
                  </button>
                ))}
              </div>
            </>
          )}
        </details>
      </aside>

      {/* ------------------------------------------------ main */}
      <section className="min-w-0">
        {currentFolder && (
          <nav className="mb-1 flex flex-wrap items-center gap-1 text-sm text-fg-faint">
            <button onClick={() => go({ folder: null })} className="hover:text-fg">Notes</button>
            {[...pathIds(currentFolder, byId)].reverse().map((id) => (
              <span key={id} className="flex items-center gap-1">
                <ChevronRight className="size-3" />
                <button onClick={() => go({ folder: id })} className="hover:text-fg">{byId.get(id)?.name}</button>
              </span>
            ))}
          </nav>
        )}
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="min-w-0 flex-1 truncate text-2xl font-bold tracking-tight md:text-3xl">{heading}</h1>
          {currentFolder && (
            <button onClick={() => newFolder(currentFolder.id)} className="inline-flex items-center gap-1.5 rounded-md border border-border px-3 py-1.5 text-sm hover:bg-bg-hover">
              <FolderPlus className="size-4" /> Sub-folder
            </button>
          )}
          <Link href={newHref} className="inline-flex items-center gap-1.5 rounded-md bg-accent px-3.5 py-1.5 text-sm font-medium text-white hover:opacity-90">
            <Plus className="size-4" /> New note
          </Link>
        </div>

        <label className="mt-5 flex items-center gap-2 rounded-lg border border-border px-3 focus-within:border-accent">
          <Search className="size-4 text-fg-faint" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search titles, tags and content…"
            className="h-10 flex-1 bg-transparent text-base outline-none sm:text-sm" />
        </label>

        {currentFolder && currentFolder.children.length > 0 && !view.q && (
          <div className="mt-5 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {currentFolder.children.map((c) => (
              <button key={c.id} onClick={() => go({ folder: c.id })} className="flex items-center gap-2.5 rounded-lg border border-border px-3 py-2.5 text-left text-sm hover:bg-bg-subtle">
                <Folder className="size-4 text-fg-faint" />
                <span className="min-w-0 flex-1 truncate font-medium">{c.name}</span>
                <span className="text-xs text-fg-faint">{c.totalCount}</span>
              </button>
            ))}
          </div>
        )}

        <ul className="mt-5 space-y-2">
          {notes.length === 0 && (
            <li className="rounded-xl border border-dashed border-border p-8 text-center text-sm text-fg-muted">
              {view.q ? "No notes match your search." : "No notes here yet."}{" "}
              <Link href={newHref} className="text-accent underline">Create one</Link>
            </li>
          )}
          {notes.map((n) => (
            <li key={n.id}>
              <Link href={`/notes/${n.id}`} className="block rounded-xl border border-border p-4 transition hover:bg-bg-subtle">
                <div className="flex items-start gap-2">
                  <span className="min-w-0 flex-1 font-semibold">{n.title}</span>
                  {n.pinned && <Pin className="size-4 shrink-0 text-accent" />}
                  {n.favorite && <Star className="size-4 shrink-0 fill-current text-warning" />}
                </div>
                {n.summary && <p className="mt-1 line-clamp-2 text-sm text-fg-muted">{n.summary}</p>}
                <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-fg-faint">
                  {n.folderPath && view.folder == null && <span className="inline-flex items-center gap-1"><Folder className="size-3" />{n.folderPath}</span>}
                  {n.conceptTitle && <span>↳ {n.conceptTitle}</span>}
                  {n.tags.map((t) => <span key={t} className="inline-flex items-center"><Hash className="size-3" />{t}</span>)}
                  <span className="ml-auto">{new Date(n.updatedAt).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" })}</span>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </section>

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
    </div>
  );
}

function pathIds(f: FolderNode | undefined, byId: Map<number, FolderNode>): Set<number> {
  const out = new Set<number>();
  for (let n = f; n; n = n.parentId != null ? byId.get(n.parentId) : undefined) out.add(n.id);
  return out;
}

function SideItem({ icon: Icon, label, count, active, onClick }: { icon: typeof Pin; label: string; count: number; active: boolean; onClick: () => void }) {
  return (
    <button onClick={onClick} className={clsx("flex w-full items-center gap-2 rounded-md px-2 py-1.5", active ? "bg-bg-hover font-medium text-fg" : "text-fg-muted hover:bg-bg-hover hover:text-fg")}>
      <Icon className="size-4" />
      <span className="flex-1 text-left">{label}</span>
      <span className="text-xs text-fg-faint">{count}</span>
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
      <div className={clsx("group relative flex items-center rounded-md", isActive ? "bg-bg-hover font-medium" : "hover:bg-bg-hover")} style={{ paddingLeft: `${node.depth * 0.75}rem` }}>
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
