"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

/** A thin bar at the top from the moment you tap a link until its page is there. */
export function NavProgress() {
  const pathname = usePathname();
  const [from, setFrom] = useState<string | null>(null);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element).closest?.("a");
      if (!a || a.target === "_blank" || a.origin !== location.origin || a.pathname === location.pathname) return;
      if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      setFrom(location.pathname);
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);

  useEffect(() => {
    if (from === null) return;
    if (from !== pathname) return setFrom(null);
    const t = setTimeout(() => setFrom(null), 20_000); // the link went nowhere
    return () => clearTimeout(t);
  }, [from, pathname]);

  if (from === null || from !== pathname) return null;
  return <div role="progressbar" aria-label="Opening the page" className="nav-progress" />;
}
