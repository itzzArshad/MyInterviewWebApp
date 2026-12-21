"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import clsx from "clsx";
import { ChartNoAxesColumn, LogOut, Search, Settings, UserRound } from "lucide-react";
import { MAIN_NAV } from "@/lib/nav";
import { Mark } from "./book/Mark";
import { ThemeToggle } from "./ThemeToggle";
import { CommandPalette } from "./CommandPalette";
import { logout, UserProvider, useMe } from "./UserContext";

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [paletteOpen, setPaletteOpen] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((o) => !o);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const isActive = (href: string) => pathname === href || pathname.startsWith(href + "/");

  return (
    <UserProvider>
      <div className="flex min-h-dvh flex-col">
        <header className="safe-top sticky top-0 z-30 border-b border-border bg-bg">
          <div className="mx-auto flex h-14 max-w-6xl items-center px-4 md:h-16 md:px-8">
            <Link href="/today" className="flex items-center gap-2.5 text-lg font-extrabold tracking-tight [font-stretch:88%]">
              <Mark className="size-7" /> Academy
            </Link>

            <nav aria-label="Main" className="ml-10 hidden h-full gap-1 md:flex">
              {MAIN_NAV.map((n) => (
                <Link
                  key={n.key}
                  href={n.href}
                  aria-current={isActive(n.href) ? "page" : undefined}
                  className={clsx(
                    "relative flex items-center px-3 text-[0.9375rem] font-semibold transition-colors",
                    isActive(n.href) ? "text-fg after:absolute after:inset-x-3 after:-bottom-px after:h-1 after:bg-fg" : "text-fg-muted hover:text-fg",
                  )}
                >
                  {n.label}
                </Link>
              ))}
            </nav>

            <div className="flex-1" />
            <button
              onClick={() => setPaletteOpen(true)}
              aria-label="Find a topic or page"
              title="Find a topic or page (Ctrl K)"
              className="flex size-10 items-center justify-center rounded-lg text-fg-muted hover:bg-bg-hover hover:text-fg"
            >
              <Search className="size-5" />
            </button>
            <ThemeToggle />
            <AccountMenu key={pathname} />
          </div>
        </header>

        <main className="flex-1 pb-24 md:pb-16">{children}</main>

        <nav aria-label="Main" className="safe-bottom fixed inset-x-0 bottom-0 z-30 border-t border-border bg-bg-elevated md:hidden">
          <ul className="grid grid-cols-5">
            {MAIN_NAV.map((n) => {
              const active = isActive(n.href);
              const Icon = n.icon;
              return (
                <li key={n.key}>
                  <Link
                    href={n.href}
                    aria-current={active ? "page" : undefined}
                    className={clsx("relative flex h-15 flex-col items-center justify-center gap-1 text-[0.6875rem] font-semibold", active ? "text-fg" : "text-fg-faint")}
                  >
                    {active && <span className="absolute inset-x-3 -top-px h-1 bg-fg" />}
                    <Icon className="size-[1.375rem]" strokeWidth={active ? 2.4 : 1.8} />
                    {n.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
      </div>
    </UserProvider>
  );
}

/** Things you open once in a while. */
function AccountMenu() {
  const me = useMe();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: Event) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !box.current?.contains(e.target as Node)) setOpen(false);
    };
    window.addEventListener("pointerdown", close);
    window.addEventListener("keydown", close);
    return () => {
      window.removeEventListener("pointerdown", close);
      window.removeEventListener("keydown", close);
    };
  }, [open]);

  const item = "flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-[0.9375rem] hover:bg-bg-hover";
  return (
    <div ref={box} className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        aria-label="Progress, settings and log out"
        aria-expanded={open}
        className="flex size-10 items-center justify-center rounded-lg text-fg-muted hover:bg-bg-hover hover:text-fg"
      >
        <UserRound className="size-5" />
      </button>
      {open && (
        <div className="absolute top-12 right-0 z-40 w-56 rounded-xl border border-border bg-bg-elevated p-1.5 shadow-xl">
          {me && <p className="truncate px-3 pt-1.5 pb-2 text-sm text-fg-muted">{me.displayName}</p>}
          <Link href="/dashboard" className={item}><ChartNoAxesColumn className="size-4" /> Progress</Link>
          <Link href="/settings" className={item}><Settings className="size-4" /> Settings</Link>
          <button onClick={logout} className={item}><LogOut className="size-4" /> Log out</button>
        </div>
      )}
    </div>
  );
}
