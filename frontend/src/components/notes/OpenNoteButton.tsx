"use client";

import { NotebookPen } from "lucide-react";
import { useNoteDock } from "./NoteDock";

/** Opens the notebook beside the lesson from anywhere in the page. */
export function OpenNoteButton({ label, className }: { label: string; className?: string }) {
  const dock = useNoteDock();
  if (!dock || dock.isOpen) return null;
  return <button onClick={dock.open} className={`btn-secondary ${className ?? ""}`}><NotebookPen className="size-5" /> {label}</button>;
}
