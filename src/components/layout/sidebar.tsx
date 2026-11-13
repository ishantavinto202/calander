"use client";

import Link from "next/link";

import { NavLink } from "@/components/layout/nav-link";
import { navigationItems } from "@/config/navigation";

export function Sidebar() {
  return (
    <aside className="bg-background fixed inset-y-0 left-0 hidden w-64 flex-col gap-2 overflow-y-auto border-r px-4 py-6 md:flex">
      <Link
        href="/today"
        className="focus-visible:ring-completion-ring mb-8 flex items-center gap-3 rounded-lg px-3 outline-none focus-visible:ring-2"
      >
        <span className="bg-medication-gym-complete grid size-9 place-items-center rounded-xl text-sm font-bold text-white">
          D
        </span>
        <span className="text-lg font-semibold tracking-tight">Discipline</span>
      </Link>
      <nav aria-label="Main navigation" className="space-y-1">
        {navigationItems.map((item) => (
          <NavLink key={item.href} {...item} />
        ))}
      </nav>
      <p className="text-muted mt-auto px-3 text-xs leading-relaxed">
        Small actions, consistently tracked.
      </p>
    </aside>
  );
}
