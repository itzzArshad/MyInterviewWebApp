"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import clsx from "clsx";
import { ChartNoAxesColumn, LogOut, Search, Settings, UserRound } from "lucide-react";
import { MAIN_NAV } from "@/lib/nav";
import { NavProgress } from "./NavProgress";
import { Mark } from "./brand/Mark";
import { WeekLine } from "./today/WeekLine";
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
      <NavProgress />
      <div className="flex min-h-dvh">
        <aside className="sticky top-0 hidden h-dvh w-58 shrink-0 flex-col border-r border-border bg-sidebar px-3 py-5 md:flex">
          <Link href="/today" className="flex items-center gap-2.5 px-2.5 font-semibold">
            <Mark className="size-6.5" /> Academy
          </Link>
          <button onClick={() => setPaletteOpen(true)} className="mt-5 flex items-center gap-3 rounded-lg border border-border bg-bg-elevated px-2.5 py-2 text-sm text-fg-muted hover:bg-sidebar-hover hover:text-fg">
            <Search className="size-[1.125rem]" /> <span className="flex-1 text-left">Search</span> <kbd className="font-sans text-xs">Ctrl K</kbd>
          </button>
          <nav aria-label="Main" className="mt-3 flex-1 overflow-y-auto">
            <ul className="space-y-0.5">
              {MAIN_NAV.map((n) => {
                const active = isActive(n.href);
                const Icon = n.icon;
                return (
                  <li key={n.key}>
                    <Link
                      href={n.href}
                      aria-current={active ? "page" : undefined}
                      className={clsx("flex items-center gap-3 rounded-lg px-2.5 py-2 text-sm transition-colors", active ? "bg-sidebar-selected font-medium text-fg" : "text-fg-muted hover:bg-sidebar-hover hover:text-fg")}
                    >
                      <Icon className="size-[1.125rem] shrink-0" strokeWidth={1.8} /> {n.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
          <WeekLine className="px-2.5 pb-3" />
          <div className="flex items-center gap-1">
            <AccountMenu key={pathname} up />
            <div className="flex-1" />
            <ThemeToggle />
          </div>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="safe-top sticky top-0 z-30 bg-bg md:hidden">
            <div className="flex h-14 items-center px-4">
              <Link href="/today" className="flex items-center gap-2.5 font-semibold"><Mark className="size-7" /> Academy</Link>
              <div className="flex-1" />
              <button onClick={() => setPaletteOpen(true)} aria-label="Find a topic or page" className="flex size-10 items-center justify-center rounded-xl text-fg-muted hover:bg-bg-hover hover:text-fg">
                <Search className="size-5" />
              </button>
              <ThemeToggle />
              <AccountMenu key={pathname} />
            </div>
          </header>

          <main className="above-bar flex-1">{children}</main>
        </div>

        <nav aria-label="Main" className="safe-bottom fixed inset-x-0 bottom-0 z-30 border-t border-border bg-sidebar md:hidden">
          <ul className="grid grid-cols-5">
            {MAIN_NAV.map((n) => {
              const active = isActive(n.href);
              const Icon = n.icon;
              return (
                <li key={n.key}>
                  <Link href={n.href} aria-current={active ? "page" : undefined} className={clsx("flex h-16 flex-col items-center justify-center gap-0.5 text-[0.6875rem]", active ? "font-medium text-accent" : "text-fg-muted")}>
                    <Icon className="size-[1.375rem]" strokeWidth={1.8} />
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
function AccountMenu({ up = false }: { up?: boolean }) {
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
        className="flex h-10 min-w-10 items-center justify-center gap-3 rounded-lg px-2.5 text-sm text-fg-muted hover:bg-bg-hover hover:text-fg"
      >
        <UserRound className="size-[1.125rem]" /> {up && <span className="max-w-28 truncate font-medium">{me?.displayName}</span>}
      </button>
      {open && (
        <div className={clsx("absolute z-40 w-56 rounded-xl border border-border bg-bg-elevated p-1.5 shadow-xl", up ? "bottom-12 left-0" : "top-12 right-0")}>
          {me && <p className="truncate px-3 pt-1.5 pb-2 text-sm text-fg-muted">{me.displayName}</p>}
          <Link href="/dashboard" className={item}><ChartNoAxesColumn className="size-4" /> Progress</Link>
          <Link href="/settings" className={item}><Settings className="size-4" /> Settings</Link>
          <button onClick={logout} className={item}><LogOut className="size-4" /> Log out</button>
        </div>
      )}
    </div>
  );
}
