"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { api } from "@/lib/api";

/** End of a lesson that has no quiz. */
export function CompleteLesson({ slug, title }: { slug: string; title: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function complete() {
    setBusy(true);
    try {
      await api(`/learn/concepts/${slug}/progress`, { method: "PUT", body: JSON.stringify({ completed: true }) });
      router.push("/today");
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }

  return (
    <div className="card p-6">
      <h1 className="text-2xl font-semibold">You read all of {title}</h1>
      <p className="mt-1 text-fg-muted">This lesson has no quiz. Mark it complete to move on to the next one.</p>
      <button onClick={complete} disabled={busy} className="btn-primary mt-5">
        {busy && <Loader2 className="size-4 animate-spin" />} Mark complete
      </button>
      {error && <p role="alert" className="mt-3 text-sm text-danger">{error}</p>}
    </div>
  );
}
