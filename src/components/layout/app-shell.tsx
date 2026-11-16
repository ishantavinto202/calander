"use client";

import { useSyncExternalStore, type ReactNode } from "react";
import { PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { MobileNavigation } from "@/components/layout/mobile-navigation";
import { Sidebar } from "@/components/layout/sidebar";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { UserMenu } from "@/components/layout/user-menu";
import { cn } from "@/lib/utils";

const KEY = "sidebar-collapsed";
const listeners = new Set<() => void>();

function subscribe(update: () => void) {
  listeners.add(update);
  return () => {
    listeners.delete(update);
  };
}
function read() {
  try {
    return localStorage.getItem(KEY) === "1";
  } catch {
    return false;
  }
}
function write(value: boolean) {
  try {
    localStorage.setItem(KEY, value ? "1" : "0");
  } catch {
    /* storage unavailable: the choice just won't persist */
  }
  listeners.forEach((listener) => listener());
}

export function AppShell({
  user,
  children,
}: {
  user: { name: string; email: string };
  children: ReactNode;
}) {
  const collapsed = useSyncExternalStore(subscribe, read, () => false);

  return (
    <div className="min-h-dvh">
      <a
        href="#main-content"
        className="bg-card fixed top-2 left-2 z-50 -translate-y-24 rounded-lg border px-4 py-3 focus:translate-y-0"
      >
        Skip to content
      </a>
      <Sidebar collapsed={collapsed} />
      <div
        className={cn(
          "transition-[margin] duration-200",
          collapsed ? "md:ml-16" : "md:ml-64",
        )}
      >
        <header className="bg-background/95 sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b px-3 backdrop-blur sm:px-6 lg:px-8">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => write(!collapsed)}
              aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              aria-expanded={!collapsed}
              className="text-secondary hover:bg-elevated hover:text-foreground focus-visible:ring-completion-ring hidden size-9 place-items-center rounded-lg outline-none focus-visible:ring-2 md:grid"
            >
              {collapsed ? (
                <PanelLeftOpen className="size-5" aria-hidden="true" />
              ) : (
                <PanelLeftClose className="size-5" aria-hidden="true" />
              )}
            </button>
            <span className="text-base font-semibold tracking-tight md:hidden">
              Discipline
            </span>
          </div>
          <div className="flex items-center gap-1">
            <ThemeToggle />
            <UserMenu name={user.name} email={user.email} />
          </div>
        </header>
        <main
          id="main-content"
          tabIndex={-1}
          className="pb-28 outline-none md:pb-8"
        >
          <div className="mx-auto w-full max-w-[1600px] px-3 py-5 sm:px-6 sm:py-6 lg:px-8">
            {children}
          </div>
        </main>
      </div>
      <MobileNavigation />
    </div>
  );
}
