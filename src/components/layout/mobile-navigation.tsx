"use client";

import { NavLink } from "@/components/layout/nav-link";
import { navigationItems } from "@/config/navigation";

export function MobileNavigation() {
  return (
    <nav
      aria-label="Mobile navigation"
      className="bg-card/95 fixed inset-x-0 bottom-0 z-20 overflow-x-auto border-t px-2 pt-1 pb-[max(0.5rem,env(safe-area-inset-bottom))] backdrop-blur md:hidden"
    >
      <div className="flex min-w-max justify-around">
        {navigationItems.map((item) => (
          <NavLink key={item.href} {...item} compact />
        ))}
      </div>
    </nav>
  );
}
