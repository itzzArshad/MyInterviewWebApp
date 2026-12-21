"use client";

import { Suspense, useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Loader2 } from "lucide-react";
import { api, ApiError } from "@/lib/api";
import type { Me } from "@/lib/types";
import { Pattern } from "@/components/book/Pattern";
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
          className="field"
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
          className="field"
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
        className="btn-primary w-full"
      >
        {loading && <Loader2 className="size-4 animate-spin" />}
        Log in
      </button>
    </form>
  );
}

export default function LoginPage() {
  return (
    <main className="grid min-h-dvh grid-rows-[9rem_1fr] bg-bg md:grid-cols-2 md:grid-rows-1">
      <div aria-hidden className="grid grid-cols-4 overflow-hidden md:grid-cols-2 md:grid-rows-2">
        {["java", "spring", "backend", "system-design"].map((s) => (
          <div key={s} data-subject={s} className="relative overflow-hidden bg-book">
            <Pattern seed={`login-${s}`} family={s} cols={3} rows={4} className="absolute inset-0 size-full" />
          </div>
        ))}
      </div>
      <div className="relative flex flex-col justify-center px-6 py-10 md:px-16">
        <div className="absolute top-4 right-4"><ThemeToggle /></div>
        <div className="w-full max-w-sm">
          <h1 className="title">Academy</h1>
          <p className="mt-3 mb-8 text-lg text-fg-muted">Your shelf of backend lessons, and the notes you wrote about them.</p>
          <Suspense>
            <LoginForm />
          </Suspense>
        </div>
      </div>
    </main>
  );
}
