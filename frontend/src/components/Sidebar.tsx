"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import clsx from "clsx";
import { ChevronRight, ChevronsLeft, LogOut, Search, Settings } from "lucide-react";
import { NAV } from "@/lib/nav";
import { logout, useMe } from "./UserContext";

interface Props {
  onNavigate?: () => void;
  onOpenSearch: () => void;
  onCollapse?: () => void;
}

export function Sidebar({ onNavigate, onOpenSearch, onCollapse }: Props) {
  const pathname = usePathname();
  const me = useMe();
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});

  return (
    <nav aria-label="Main" className="flex h-full flex-col bg-bg-subtle text-sm">
      <div className="flex h-12 items-center justify-between px-3">
        <Link href="/today" onClick={onNavigate} className="flex items-center gap-2 rounded-lg px-1.5 py-1 hover:bg-bg-hover">
          <span className="flex size-6 items-center justify-center rounded-lg bg-[#1f2f6b] text-[11px] font-bold text-white">B<span className="text-start">A</span></span>
          <span className="font-semibold">Backend Academy</span>
        </Link>
        {onCollapse && (
          <button
            onClick={onCollapse}
            aria-label="Collapse sidebar"
            className="flex size-7 items-center justify-center rounded-lg text-fg-faint hover:bg-bg-hover hover:text-fg"
          >
            <ChevronsLeft className="size-4" />
          </button>
        )}
      </div>

      <div className="px-2 pb-2">
        <button
          onClick={onOpenSearch}
          className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-fg-muted hover:bg-bg-hover"
        >
          <Search className="size-4" />
          <span className="flex-1 text-left">Search</span>
          <kbd className="hidden rounded border border-border px-1.5 text-[10px] text-fg-faint md:inline">Ctrl K</kbd>
        </button>
      </div>

      <ul className="flex-1 space-y-0.5 overflow-y-auto px-2">
        {NAV.filter((n) => n.available).map((item) => {
          const active = pathname === item.href || pathname.startsWith(item.href + "/");
          const isOpen = expanded[item.key];
          const Icon = item.icon;
          return (
            <li key={item.key}>
              <div
                className={clsx(
                  "group flex items-center rounded-lg",
                  active ? "bg-accent-soft font-semibold text-accent" : "text-fg-muted hover:bg-bg-hover hover:text-fg",
                )}
              >
                {item.children ? (
                  <button
                    onClick={() => setExpanded((s) => ({ ...s, [item.key]: !s[item.key] }))}
                    aria-label={isOpen ? `Collapse ${item.label}` : `Expand ${item.label}`}
                    aria-expanded={isOpen}
                    className="ml-1 flex size-6 items-center justify-center rounded text-fg-faint hover:bg-border"
                  >
                    <ChevronRight className={clsx("size-3.5 transition-transform", isOpen && "rotate-90")} />
                  </button>
                ) : (
                  <span className="ml-1 size-6" />
                )}
                <Link href={item.href} onClick={onNavigate} className="flex flex-1 items-center gap-2.5 py-2 pr-2.5">
                  <Icon className="size-4 shrink-0" />
                  <span className="flex-1 truncate">{item.label}</span>
                </Link>
              </div>
              {item.children && isOpen && (
                <ul className="mt-0.5 ml-[34px] space-y-0.5 border-l border-border pl-2">
                  {item.children.map((c) => (
                    <li key={c.href}>
                      <Link
                        href={c.href}
                        onClick={onNavigate}
                        className="block truncate rounded-lg px-2 py-1 text-fg-muted hover:bg-bg-hover hover:text-fg"
                      >
                        {c.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </li>
          );
        })}
      </ul>

      <div className="border-t border-border p-2">
        <div className="flex items-center gap-2 rounded-lg px-2 py-1.5">
          <span className="flex size-7 items-center justify-center rounded-full bg-accent-soft text-xs font-semibold text-accent">
            {(me?.displayName ?? "?").slice(0, 1).toUpperCase()}
          </span>
          <span className="flex-1 truncate">{me?.displayName ?? "…"}</span>
          <Link
            href="/settings"
            onClick={onNavigate}
            aria-label="Settings"
            title="Settings"
            className="flex size-8 items-center justify-center rounded-lg text-fg-faint hover:bg-bg-hover hover:text-fg"
          >
            <Settings className="size-4" />
          </Link>
          <button
            onClick={logout}
            aria-label="Log out"
            title="Log out"
            className="flex size-8 items-center justify-center rounded-lg text-fg-faint hover:bg-bg-hover hover:text-danger"
          >
            <LogOut className="size-4" />
          </button>
        </div>
      </div>
    </nav>
  );
}
