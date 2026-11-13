"use client";

import { useRef } from "react";
import { Ellipsis } from "lucide-react";
import { usePathname } from "next/navigation";
import { NavLink } from "@/components/layout/nav-link";
import { navigationItems } from "@/config/navigation";

export function MobileNavigation() {
  const menu = useRef<HTMLDetailsElement>(null);
  const pathname = usePathname();
  const extraItems = navigationItems.slice(2);
  const activeExtra = extraItems.find((item) => item.href === pathname);

  return (
    <nav
      aria-label="Mobile navigation"
      className="bg-card/95 fixed inset-x-0 bottom-0 z-20 border-t px-2 pt-1 pb-[max(0.5rem,env(safe-area-inset-bottom))] backdrop-blur md:hidden"
    >
      <div className="flex items-center justify-around">
        {navigationItems.slice(0, 2).map((item) => (
          <NavLink key={item.href} {...item} compact />
        ))}
        <details
          ref={menu}
          className="group"
          onKeyDown={(event) => {
            if (event.key === "Escape" && menu.current) {
              menu.current.open = false;
              menu.current.querySelector("summary")?.focus();
            }
          }}
          onBlur={(event) => {
            if (
              !event.currentTarget.contains(event.relatedTarget) &&
              menu.current
            )
              menu.current.open = false;
          }}
        >
          <summary className="text-secondary focus-visible:ring-completion-ring group-open:bg-elevated flex min-w-20 cursor-pointer list-none flex-col items-center gap-1 rounded-xl px-2 py-2 text-[11px] font-medium outline-none focus-visible:ring-2 [&::-webkit-details-marker]:hidden">
            <Ellipsis className="size-5" aria-hidden="true" />
            <span>{activeExtra ? activeExtra.label : "More"}</span>
          </summary>
          <div
            className="bg-card absolute right-3 bottom-full mb-2 w-56 rounded-2xl border p-2 shadow-xl"
            onClick={(event) => {
              if ((event.target as HTMLElement).closest("a") && menu.current)
                menu.current.open = false;
            }}
          >
            {extraItems.map((item) => (
              <NavLink key={item.href} {...item} />
            ))}
          </div>
        </details>
      </div>
    </nav>
  );
}
