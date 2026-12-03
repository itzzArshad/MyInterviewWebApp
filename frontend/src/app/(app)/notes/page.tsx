import type { Metadata } from "next";
import { Suspense } from "react";
import { NotesLibrary } from "@/components/notes/NotesLibrary";

export const metadata: Metadata = { title: "Notes" };

export default function NotesPage() {
  return (
    <div className="mx-auto max-w-6xl px-5 py-8 md:px-10 md:py-10">
      <Suspense>
        <NotesLibrary />
      </Suspense>
    </div>
  );
}
