"use client";

import Link from "next/link";

import { NavLink } from "@/components/layout/nav-link";
import { navigationItems } from "@/config/navigation";
import { cn } from "@/lib/utils";

export function Sidebar({ collapsed = false }: { collapsed?: boolean }) {
  return (
    <aside
      className={cn(
        "bg-background fixed inset-y-0 left-0 z-20 hidden flex-col gap-2 overflow-y-auto border-r py-6 transition-[width] duration-200 md:flex",
        collapsed ? "w-16 px-2" : "w-64 px-4",
      )}
    >
      <Link
        href="/today"
        aria-label="Discipline home"
        className={cn(
          "focus-visible:ring-completion-ring mb-8 flex items-center gap-3 rounded-lg outline-none focus-visible:ring-2",
          collapsed ? "justify-center" : "px-3",
        )}
      >
        <span className="bg-medication-gym-complete grid size-9 shrink-0 place-items-center rounded-xl text-sm font-bold text-white">
          D
        </span>
        {!collapsed && (
          <span className="text-lg font-semibold tracking-tight">
            Discipline
          </span>
        )}
      </Link>
      <nav aria-label="Main navigation" className="space-y-1">
        {navigationItems.map((item) => (
          <NavLink key={item.href} {...item} iconOnly={collapsed} />
        ))}
      </nav>
      {!collapsed && (
        <p className="text-muted mt-auto px-3 text-xs leading-relaxed">
          Small actions, consistently tracked.
        </p>
      )}
    </aside>
  );
}
