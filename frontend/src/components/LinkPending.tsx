"use client";

import { useLinkStatus } from "next/link";
import { Loader2 } from "lucide-react";

/** Goes inside a Link: a small spinner while its page is on the way. */
export function LinkPending() {
  const { pending } = useLinkStatus();
  return pending ? <Loader2 className="size-4 shrink-0 animate-spin text-accent" aria-label="Opening" /> : null;
}
