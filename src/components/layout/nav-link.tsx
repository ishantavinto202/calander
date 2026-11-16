"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import type { NavigationItem } from "@/config/navigation";
import { cn } from "@/lib/utils";

type NavLinkProps = NavigationItem & {
  compact?: boolean;
  iconOnly?: boolean;
};

export function NavLink({
  href,
  label,
  icon: Icon,
  compact = false,
  iconOnly = false,
}: NavLinkProps) {
  const pathname = usePathname();
  const active = pathname === href;

  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      aria-label={iconOnly ? label : undefined}
      title={iconOnly ? label : undefined}
      className={cn(
        "focus-visible:ring-completion-ring flex items-center rounded-xl text-sm font-medium transition-colors outline-none focus-visible:ring-2",
        compact
          ? "min-w-14 flex-col gap-1 px-2 py-2 text-[0.6875rem]"
          : iconOnly
            ? "justify-center py-2.5"
            : "gap-3 px-3 py-2.5",
        active
          ? "bg-elevated text-foreground"
          : "text-secondary hover:bg-elevated hover:text-foreground",
      )}
    >
      <Icon className="size-5 shrink-0" aria-hidden="true" />
      {!iconOnly && <span>{label}</span>}
    </Link>
  );
}
