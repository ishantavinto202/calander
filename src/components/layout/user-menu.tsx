"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { LogoutButton } from "@/features/auth/components/auth-form";

export function UserMenu({ name, email }: { name: string; email: string }) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const initials =
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join("") || "?";

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    const onClick = (event: MouseEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onClick);
    };
  }, [open]);

  return (
    <div ref={root} className="relative">
      <button
        type="button"
        aria-label="Account menu"
        aria-expanded={open}
        aria-haspopup="true"
        onClick={() => setOpen((value) => !value)}
        className="bg-calendar-accent text-calendar-on-accent focus-visible:ring-completion-ring grid size-9 place-items-center rounded-full text-sm font-semibold outline-none focus-visible:ring-2"
      >
        {initials}
      </button>
      {open && (
        <div className="bg-card absolute right-0 z-40 mt-2 w-64 space-y-3 rounded-xl border p-3 shadow-lg">
          <div className="min-w-0">
            <p className="truncate text-sm font-medium">{name}</p>
            <p className="text-secondary truncate text-xs">{email}</p>
          </div>
          <Link
            href="/settings"
            onClick={() => setOpen(false)}
            className="hover:bg-elevated focus-visible:ring-completion-ring block rounded-lg px-2 py-2 text-sm outline-none focus-visible:ring-2"
          >
            Settings
          </Link>
          <LogoutButton />
        </div>
      )}
    </div>
  );
}
