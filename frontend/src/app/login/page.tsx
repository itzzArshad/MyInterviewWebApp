"use client";

import { Suspense, useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Loader2 } from "lucide-react";
import { api, ApiError } from "@/lib/api";
import type { Me } from "@/lib/types";
import { ThemeToggle } from "@/components/ThemeToggle";

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await api<Me>("/auth/login", { method: "POST", body: JSON.stringify({ username, password }) });
      const next = params.get("next");
      // Only allow internal redirects.
      router.replace(next && next.startsWith("/") && !next.startsWith("//") ? next : "/today");
      router.refresh();
    } catch (err) {
      setError(
        err instanceof ApiError && err.status !== 500
          ? err.message
          : "Cannot reach the server. If it was asleep, wait a few seconds and try again.",
      );
      setLoading(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <label className="block">
        <span className="mb-1.5 block text-sm font-medium text-fg-muted">Username</span>
        <input
          autoComplete="username"
          autoCapitalize="none"
          required
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          className="w-full rounded-lg border border-border bg-bg px-3 py-2.5 text-base outline-none transition focus:border-accent sm:text-sm"
        />
      </label>
      <label className="block">
        <span className="mb-1.5 block text-sm font-medium text-fg-muted">Password</span>
        <input
          type="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="w-full rounded-lg border border-border bg-bg px-3 py-2.5 text-base outline-none transition focus:border-accent sm:text-sm"
        />
      </label>
      {error && (
        <p role="alert" className="rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger">
          {error}
        </p>
      )}
      <button
        type="submit"
        disabled={loading}
        className="flex w-full items-center justify-center gap-2 rounded-lg bg-accent-strong px-3 py-2.5 text-sm font-medium text-white transition hover:opacity-90 disabled:opacity-60"
      >
        {loading && <Loader2 className="size-4 animate-spin" />}
        Continue
      </button>
    </form>
  );
}

export default function LoginPage() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-bg px-4">
      <div className="absolute top-4 right-4">
        <ThemeToggle />
      </div>
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex size-14 items-center justify-center rounded-2xl bg-[#1f2f6b] text-xl font-bold text-white">B<span className="text-start">A</span></div>
          <h1 className="text-2xl font-semibold tracking-tight">Backend Academy</h1>
          <p className="mt-1 text-sm text-fg-muted">Five minutes a day is enough to start.</p>
        </div>
        <div className="card bg-bg-elevated p-6 shadow-sm">
          <Suspense>
            <LoginForm />
          </Suspense>
        </div>
      </div>
    </main>
  );
}
