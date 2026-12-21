import { Loader2 } from "lucide-react";

export default function Loading() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-3 text-fg-muted">
      <Loader2 className="size-6 animate-spin" />
      <p className="text-sm">Getting your session ready</p>
    </div>
  );
}
