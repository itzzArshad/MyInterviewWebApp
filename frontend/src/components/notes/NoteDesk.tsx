"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { emptyAnswers, isEmpty, parseContent, type NoteContent } from "@/lib/my-note";
import type { NoteDetail } from "@/lib/types";
import { NoteForm, SaveStatus } from "./NoteForm";
import type { NoteTopic } from "./NoteDock";
import { draftKey, readDraft, useNoteSaver } from "./useNoteSaver";

/** A whole page to write on, when you are not next to a lesson. */
export function NoteDesk({ note, topic, folderId = null }: { note: NoteDetail | null; topic: NoteTopic | null; folderId?: number | null }) {
  const router = useRouter();
  // A topic's note uses the same key as the notebook beside the lesson, so an unsaved line is found in both places.
  const [key] = useState(() => {
    const topicNote = topic && (!note || parseContent(note.bodyMd).kind === "answers");
    return draftKey(topicNote ? topic.slug : note ? String(note.id) : "new");
  });
  const [title, setTitle] = useState(note?.title ?? topic?.title ?? "");
  const [content, setContent] = useState<NoteContent>(note ? parseContent(note.bodyMd) : { kind: "answers", answers: emptyAnswers() });
  const [leaving, setLeaving] = useState(false);
  const { state, change, finish } = useNoteSaver(note, topic?.slug ?? null, folderId, key);

  useEffect(() => {
    const d = readDraft(key);
    if (!d) return;
    setTitle(d.title);
    setContent(d.content);
    change(d);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const update = (t: string, c: NoteContent) => {
    setTitle(t);
    setContent(c);
    change({ title: t, content: c });
  };
  const missingTitle = !title.trim() && !isEmpty(content);

  async function done() {
    setLeaving(true);
    const saved = await finish();
    router.push(saved ? `/notes/${saved.id}` : "/notes");
    router.refresh();
  }

  return (
    <div data-subject={topic?.subject ?? "none"} className="mx-auto max-w-4xl px-4 py-6 md:px-8 md:py-10">
      <div className="mb-5 flex items-center justify-between gap-4">
        {topic ? <Link href={`/learn/${topic.slug}`} className="text-fg-muted underline underline-offset-4 hover:text-fg">Open the lesson</Link> : <span />}
        <div className="flex items-center gap-4">
          <SaveStatus state={isEmpty(content) || missingTitle ? "idle" : state} />
          <button onClick={done} disabled={leaving || missingTitle} className="btn-primary">{leaving && <Loader2 className="size-4 animate-spin" />} Done</button>
        </div>
      </div>
      <div className="bg-paper">
        <label className="block bg-book px-5 py-7 text-book-ink md:px-10 md:py-10">
          <span className="sr-only">Title</span>
          <input
            value={title}
            maxLength={200}
            onChange={(e) => update(e.target.value, content)}
            placeholder="What is this note about?"
            autoFocus={!title}
            className="w-full bg-transparent text-3xl font-extrabold tracking-tight outline-none [font-stretch:88%] placeholder:text-current placeholder:opacity-70 md:text-5xl"
          />
        </label>
        {missingTitle && <p role="alert" className="px-5 pt-5 text-danger md:px-10">Give the note a title so it can be saved.</p>}
        <div className="px-5 pb-4 *:*:first:border-t-0 md:px-10">
          <NoteForm wide content={content} focusFirst={!!title} onChange={(c) => update(title, c)} />
        </div>
      </div>
    </div>
  );
}
