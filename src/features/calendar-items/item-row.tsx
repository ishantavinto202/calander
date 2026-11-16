"use client";

import { useState, type ReactNode } from "react";
import { Lock, LockOpen } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  resolveCategory,
  type CalendarDayItem,
  type CustomCategory,
} from "@/types/calendar";
import type { DayItems } from "./use-day-items";

export function ItemRow({
  item,
  update,
  categories,
  size = "compact",
  extra,
}: {
  item: CalendarDayItem;
  update: DayItems["update"];
  categories: CustomCategory[];
  size?: "compact" | "comfortable";
  extra?: ReactNode;
}) {
  const [draft, setDraft] = useState<string | null>(null);

  function commit() {
    if (draft === null) return;
    const next = draft.trim();
    setDraft(null);
    if (next && next !== item.title) void update(item.id, { title: next });
  }

  const textClass = cn(
    "min-w-0 flex-1 truncate",
    size === "compact" ? "text-sm sm:text-xs" : "text-sm",
    item.isCompleted && "line-through",
  );

  return (
    <li
      onClick={(event) => event.stopPropagation()}
      className={cn(
        "group/item flex w-full flex-wrap items-center gap-1.5 rounded-md border px-1.5",
        size === "compact" ? "py-1.5 sm:py-0.5" : "py-1",
        resolveCategory(item.category, categories).chip,
        item.isCompleted && "opacity-70",
      )}
    >
      <input
        type="checkbox"
        checked={item.isCompleted}
        onChange={(event) =>
          void update(item.id, { isCompleted: event.target.checked })
        }
        aria-label={`Mark “${item.title}” ${item.isCompleted ? "incomplete" : "complete"}`}
        className="accent-calendar-accent focus-visible:ring-completion-ring size-4 shrink-0 rounded outline-none focus-visible:ring-2 sm:size-3.5"
      />
      {item.isLocked ? (
        <span className={textClass} title={item.title}>
          {item.title}
        </span>
      ) : (
        <input
          value={draft ?? item.title}
          maxLength={120}
          aria-label={`Rename “${item.title}”`}
          onChange={(event) => setDraft(event.target.value)}
          onBlur={commit}
          onKeyDown={(event) => {
            if (event.key === "Enter") event.currentTarget.blur();
            if (event.key === "Escape") {
              setDraft(null);
              event.currentTarget.blur();
            }
          }}
          className={cn(
            textClass,
            "focus-visible:ring-completion-ring rounded bg-transparent px-1 outline-none focus-visible:ring-2",
          )}
        />
      )}
      <button
        type="button"
        onClick={() => void update(item.id, { isLocked: !item.isLocked })}
        aria-pressed={item.isLocked}
        aria-label={`${item.isLocked ? "Unlock" : "Lock"} “${item.title}”`}
        title={
          item.isLocked
            ? "Locked – click to unlock"
            : "Unlocked – click to lock"
        }
        className={cn(
          "focus-visible:ring-completion-ring grid size-5 shrink-0 place-items-center rounded opacity-70 outline-none hover:opacity-100 focus-visible:ring-2",
          // On phones, unlocked chips give the lock's space to the title;
          // locking is still available in the day card.
          size === "compact" && !item.isLocked && "hidden sm:grid",
        )}
      >
        {item.isLocked ? (
          <Lock className="size-3.5" aria-hidden="true" />
        ) : (
          <LockOpen className="size-3.5" aria-hidden="true" />
        )}
      </button>
      {extra && (
        <div className="flex basis-full items-center gap-1.5 pl-6">{extra}</div>
      )}
    </li>
  );
}
