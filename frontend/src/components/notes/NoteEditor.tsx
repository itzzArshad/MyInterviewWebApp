"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import clsx from "clsx";
import { AlertTriangle, BookOpen, Check, CheckCircle2, ClipboardCopy, Loader2, Save, X, XCircle } from "lucide-react";
import { api, ApiError } from "@/lib/api";
import type { NoteDetail, NoteFolder, NotePreview } from "@/lib/types";
import { InlineMarkdown } from "@/components/markdown/InlineMarkdown";
import { buildTree, flatten } from "./folders";

export interface ConceptContext {
  slug: string;
  title: string;
  subjectTitle: string;
  chapterTitle: string;
}

const draftKey = (id: number | null) => `academy.notes.draft.${id ?? "new"}`;
const readDraft = (id: number | null) => {
  try {
    return localStorage.getItem(draftKey(id));
  } catch {
    return null;
  }
};
const writeDraft = (id: number | null, v: string | null) => {
  try {
    if (v === null) localStorage.removeItem(draftKey(id));
    else localStorage.setItem(draftKey(id), v);
  } catch {
    /* storage unavailable */
  }
};

export function NoteEditor({
  note,
  folders,
  initialFolderId,
  concept,
}: {
  note?: NoteDetail;
  folders: NoteFolder[];
  initialFolderId: number | null;
  concept: ConceptContext | null;
}) {
  const router = useRouter();
  const id = note?.id ?? null;
  const [text, setText] = useState(note?.sourceMd ?? "");
  const [folderId, setFolderId] = useState<number | null>(note?.folderId ?? initialFolderId);
  const [linked, setLinked] = useState<ConceptContext | null>(concept);
  const [tagsInput, setTagsInput] = useState<string | null>(note ? note.tags.join(", ") : null); // null = use tags from the paste
  const [topic, setTopic] = useState(note?.title ?? concept?.title ?? "");
  const [focus, setFocus] = useState("");
  const [template, setTemplate] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [showPrompt, setShowPrompt] = useState(false);
  const [preview, setPreview] = useState<NotePreview | null>(null);
  const [checking, setChecking] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveErrors, setSaveErrors] = useState<string[] | null>(null);
  const [tab, setTab] = useState<"write" | "preview">("write");
  const [restored, setRestored] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const original = note?.sourceMd ?? "";
  const dirty = text !== original;

  const folderOptions = useMemo(() => flatten(buildTree(folders)), [folders]);

  useEffect(() => {
    api<{ template: string }>("/notes/prompt-template").then((t) => setTemplate(t.template)).catch(() => {});
    const d = readDraft(id);
    if (d && d !== original) {
      setText(d);
      setRestored(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    writeDraft(id, dirty ? text : null);
    if (timer.current) clearTimeout(timer.current);
    if (!text.trim()) return setPreview(null);
    timer.current = setTimeout(async () => {
      setChecking(true);
      try {
        setPreview(await api<NotePreview>("/notes/preview", { method: "POST", body: JSON.stringify({ markdown: text }) }));
      } catch {
        /* keep last preview */
      } finally {
        setChecking(false);
      }
    }, 450);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [text, dirty, id]);

  useEffect(() => {
    const h = (e: BeforeUnloadEvent) => dirty && e.preventDefault();
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, [dirty]);

  const prompt = useMemo(() => {
    if (!template) return "";
    const context = [
      linked ? `This note is for the topic "${linked.title}" (${linked.subjectTitle} → ${linked.chapterTitle}) in my Java backend curriculum.` : null,
      focus.trim() ? `Focus especially on: ${focus.trim()}` : null,
    ].filter(Boolean).join("\n");
    const t = topic.trim() || "<write your topic here>";
    return template.replaceAll("{{TOPIC}}", t).replace("{{CONTEXT}}\n", context ? context + "\n" : "").replace("{{CONTEXT}}", context);
  }, [template, topic, focus, linked]);

  async function copyPrompt() {
    try {
      await navigator.clipboard.writeText(prompt);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setShowPrompt(true);
    }
  }

  const tags = tagsInput === null ? null : tagsInput.split(",").map((t) => t.trim()).filter(Boolean);

  async function save() {
    setSaving(true);
    setSaveErrors(null);
    try {
      let saved: NoteDetail;
      if (!note) {
        saved = await api<NoteDetail>("/notes", {
          method: "POST",
          body: JSON.stringify({ markdown: text, folderId, conceptSlug: linked?.slug ?? null, tags }),
        });
      } else {
        saved = await api<NoteDetail>(`/notes/${note.id}`, {
          method: "PATCH",
          body: JSON.stringify({ markdown: dirty ? text : undefined, tags: tags ?? undefined, conceptSlug: linked?.slug ?? "" }),
        });
        if (folderId !== note.folderId) {
          saved = await api<NoteDetail>(`/notes/${note.id}/move`, { method: "POST", body: JSON.stringify({ folderId }) });
        }
      }
      writeDraft(id, null);
      router.push(`/notes/${saved.id}`);
      router.refresh();
    } catch (e) {
      setSaveErrors(e instanceof ApiError && Array.isArray(e.problem?.errors) ? (e.problem!.errors as string[]) : [(e as Error).message]);
      setSaving(false);
    }
  }

  const canSave = !!text.trim() && !!preview?.valid && !saving && !checking;
  const status = !text.trim() ? null : !preview ? "checking" : !preview.valid ? "error" : preview.warnings.length ? "warn" : "ok";

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 md:px-8 md:py-8">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link href={note ? `/notes/${note.id}` : "/notes"} className="text-sm text-fg-faint hover:text-fg">← {note ? note.title : "Notes"}</Link>
          <h1 className="mt-1 text-2xl font-bold tracking-tight">{note ? "Edit note" : "New note"}</h1>
        </div>
        <button onClick={save} disabled={!canSave}
          className="inline-flex items-center gap-1.5 rounded-md bg-accent px-4 py-1.5 text-sm font-medium text-white hover:opacity-90 disabled:opacity-40">
          {saving ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />} Save note
        </button>
      </div>

      {/* Step 1: prompt */}
      <section className="mt-5 rounded-xl border border-border p-4">
        <p className="text-sm font-medium">1. Get the notes from ChatGPT or Claude</p>
        <div className="mt-3 grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
          <input value={topic} onChange={(e) => setTopic(e.target.value)} placeholder="Topic, e.g. Kafka consumer groups"
            className="rounded-md border border-border bg-bg px-3 py-2 text-base outline-none focus:border-accent sm:text-sm" />
          <input value={focus} onChange={(e) => setFocus(e.target.value)} placeholder="Optional focus, e.g. rebalancing, interview Qs"
            className="rounded-md border border-border bg-bg px-3 py-2 text-base outline-none focus:border-accent sm:text-sm" />
          <button onClick={copyPrompt} disabled={!template || !topic.trim()}
            className={clsx("inline-flex items-center justify-center gap-1.5 rounded-md border px-3 py-2 text-sm disabled:opacity-50",
              copied ? "border-success/40 bg-success/10 text-success" : "border-border hover:bg-bg-hover")}>
            {copied ? <Check className="size-4" /> : <ClipboardCopy className="size-4" />} {copied ? "Copied" : "Copy notes prompt"}
          </button>
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-fg-faint">
          {linked ? (
            <span className="inline-flex items-center gap-1 rounded bg-accent-soft px-2 py-0.5 text-accent">
              <BookOpen className="size-3" /> Linked to {linked.title}
              <button onClick={() => setLinked(null)} aria-label="Unlink topic"><X className="size-3" /></button>
            </span>
          ) : (
            <span>Not linked to a curriculum topic (link from a lesson page with “Add a note”).</span>
          )}
          <button onClick={() => setShowPrompt((s) => !s)} className="hover:text-fg">{showPrompt ? "Hide prompt" : "View prompt"}</button>
        </div>
        {showPrompt && (
          <textarea readOnly value={prompt} onFocus={(e) => e.currentTarget.select()} rows={10}
            className="mt-2 w-full rounded-lg border border-border bg-bg-subtle p-3 font-mono text-xs" />
        )}
      </section>

      {/* Step 2: organise */}
      <section className="mt-3 grid gap-3 sm:grid-cols-2">
        <label className="block text-sm">
          <span className="text-xs text-fg-muted">Folder</span>
          <select value={folderId ?? ""} onChange={(e) => setFolderId(e.target.value ? Number(e.target.value) : null)}
            className="mt-1 w-full rounded-md border border-border bg-bg px-3 py-2 text-base outline-none focus:border-accent sm:text-sm">
            <option value="">— Top level —</option>
            {folderOptions.map((f) => (
              <option key={f.id} value={f.id}>{"  ".repeat(f.depth)}{f.name}</option>
            ))}
          </select>
        </label>
        <label className="block text-sm">
          <span className="text-xs text-fg-muted">Tags (comma separated)</span>
          <input
            value={tagsInput ?? preview?.tags.join(", ") ?? ""}
            onChange={(e) => setTagsInput(e.target.value)}
            placeholder="taken from the note's front matter"
            className="mt-1 w-full rounded-md border border-border bg-bg px-3 py-2 text-base outline-none focus:border-accent sm:text-sm"
          />
        </label>
      </section>

      {restored && dirty && (
        <p className="mt-3 flex items-center gap-2 text-sm text-warning">
          <AlertTriangle className="size-4" /> Restored your unsaved draft.
          <button className="underline" onClick={() => { setText(original); setRestored(false); }}>Discard it</button>
        </p>
      )}

      {/* Validation */}
      {status && (
        <div className={clsx("mt-3 rounded-lg border px-3.5 py-2.5 text-sm",
          status === "ok" && "border-success/40 bg-success/5", status === "warn" && "border-warning/40 bg-warning/5",
          status === "error" && "border-danger/40 bg-danger/5", status === "checking" && "border-border")}>
          <p className="flex items-center gap-2 font-medium">
            {checking || status === "checking" ? <Loader2 className="size-4 animate-spin text-fg-faint" />
              : status === "ok" ? <CheckCircle2 className="size-4 text-success" />
              : status === "warn" ? <AlertTriangle className="size-4 text-warning" /> : <XCircle className="size-4 text-danger" />}
            {preview ? (preview.valid ? `"${preview.title}" · ${preview.sections} sections` : "Fix these before saving") : "Checking…"}
          </p>
          {[...(saveErrors ?? preview?.errors ?? [])].length > 0 && (
            <ul className="mt-1.5 list-disc pl-5 text-danger">{(saveErrors ?? preview!.errors).map((e, i) => <li key={i}>{e}</li>)}</ul>
          )}
          {preview && preview.warnings.length > 0 && (
            <ul className="mt-1.5 list-disc pl-5 text-warning">{preview.warnings.map((w, i) => <li key={i}>{w}</li>)}</ul>
          )}
        </div>
      )}

      {/* Step 3: paste + preview */}
      <div className="mt-4 flex gap-1 lg:hidden">
        {(["write", "preview"] as const).map((t) => (
          <button key={t} onClick={() => setTab(t)} className={clsx("rounded-md px-3 py-1.5 text-sm capitalize", tab === t ? "bg-fg text-bg" : "text-fg-muted hover:bg-bg-hover")}>{t}</button>
        ))}
      </div>
      <div className="mt-3 grid gap-4 lg:mt-4 lg:grid-cols-2">
        <textarea value={text} onChange={(e) => setText(e.target.value)} spellCheck={false}
          placeholder={"2. Paste the whole answer here (use the chat's copy button).\n\n---\ntitle: …\nsummary: …\ntags: [java, …]\n---\n\n## Overview\n…"}
          className={clsx("h-[65dvh] w-full resize-none rounded-xl border border-border bg-bg p-4 font-mono text-[13px] leading-relaxed outline-none focus:border-accent", tab === "preview" && "hidden lg:block")} />
        <div className={clsx("h-[65dvh] overflow-y-auto rounded-xl border border-border p-5", tab === "write" && "hidden lg:block")}>
          {preview?.body ? (
            <>
              {preview.title && <h2 className="text-2xl font-bold tracking-tight">{preview.title}</h2>}
              {preview.summary && <p className="mt-1 mb-4 text-fg-muted">{preview.summary}</p>}
              <InlineMarkdown compact={false}>{preview.body}</InlineMarkdown>
            </>
          ) : (
            <p className="text-sm text-fg-faint">The preview appears here. Code highlighting is applied after saving.</p>
          )}
        </div>
      </div>
    </div>
  );
}
