import clsx from "clsx";
import { Bookmark, Check } from "lucide-react";
import { Pattern } from "./Pattern";

interface Props {
  subject: string;
  /** Decides which shapes are used, so a chapter looks like a series. */
  chapter: string;
  slug: string;
  title: string;
  /** Position on the shelf, e.g. "3.2". */
  label?: string;
  /** false = the lesson has not been written yet: an empty outline waiting for its cover. */
  written?: boolean;
  done?: boolean;
  /** 0–1 while reading. */
  reading?: boolean;
  bookmarked?: boolean;
  className?: string;
}

/** A topic as a pocket book. */
export function Cover({ subject, chapter, slug, title, label, written = true, done, reading, bookmarked, className }: Props) {
  return (
    <div data-subject={subject} className={clsx("cover flex flex-col", !written && "cover-blank", className)}>
      <div className="flex flex-1 flex-col p-[8cqw]">
        <span className="cover-label flex items-center justify-between gap-1">
          <span>{label}</span>
          {bookmarked && <Bookmark className="size-[1.1em] fill-current" aria-label="Bookmarked" />}
        </span>
        <span className="cover-title mt-[3cqw]">{title}</span>
        {!written && <span className="cover-label mt-auto font-normal">Not added yet</span>}
      </div>
      {written && <Pattern seed={slug} family={chapter} cols={4} rows={2} className="block w-full shrink-0" />}
      {(done || reading) && (
        <span className={clsx("absolute right-[7cqw] bottom-0 flex h-[20cqw] w-[13cqw] items-center justify-center", done ? "bg-fg text-bg" : "bg-white text-black")}
          style={{ clipPath: "polygon(0 0, 100% 0, 100% 100%, 50% 80%, 0 100%)", top: 0, bottom: "auto" }}>
          {done ? <Check className="size-[8cqw]" strokeWidth={3.5} aria-label="Finished" /> : <span className="size-[4cqw] rounded-full bg-black" role="img" aria-label="Reading" />}
        </span>
      )}
    </div>
  );
}
