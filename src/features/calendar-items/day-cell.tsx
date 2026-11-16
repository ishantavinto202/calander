"use client";

import { useState, type ReactNode } from "react";
import { Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import type { CalendarDayItem } from "@/types/calendar";
import { ItemRow } from "./item-row";
import type { DayItems } from "./use-day-items";

export function DayCell({
  date,
  header,
  items,
  api,
  className,
}: {
  date: string;
  header: ReactNode;
  items: CalendarDayItem[];
  api: Pick<DayItems, "add" | "update" | "categories">;
  className?: string;
}) {
  const [adding, setAdding] = useState(false);
  const [title, setTitle] = useState("");

  function submit() {
    const value = title.trim();
    if (value) void api.add(date, value);
    setTitle("");
    setAdding(false);
  }

  return (
    <div className={cn("flex min-h-0 flex-col", className)}>
      <div className="flex shrink-0 items-center pr-1">
        {header}
        <button
          type="button"
          onClick={() => setAdding(true)}
          aria-label={`Add item on ${date}`}
          title="Add item"
          className="text-secondary hover:bg-elevated hover:text-foreground focus-visible:ring-completion-ring ml-auto flex h-6 shrink-0 items-center gap-0.5 rounded-full border px-1.5 text-xs outline-none focus-visible:ring-2"
        >
          <Plus className="size-3.5" aria-hidden="true" />
          <span className="hidden sm:inline">Add item</span>
        </button>
      </div>
      <ul
        aria-label={`Items for ${date}`}
        tabIndex={items.length > 3 ? 0 : undefined}
        className="min-h-0 flex-1 scrollbar-thin space-y-1 overflow-y-auto px-1 pb-1"
      >
        {adding && (
          <li>
            <input
              autoFocus
              value={title}
              maxLength={120}
              aria-label={`New item for ${date}`}
              placeholder="New item…"
              onChange={(event) => setTitle(event.target.value)}
              onBlur={submit}
              onKeyDown={(event) => {
                if (event.key === "Enter") submit();
                if (event.key === "Escape") {
                  setTitle("");
                  setAdding(false);
                }
              }}
              className="bg-card focus-visible:ring-completion-ring w-full rounded border px-1.5 py-0.5 text-xs outline-none focus-visible:ring-2"
            />
          </li>
        )}
        {items.map((item) => (
          <ItemRow
            key={item.id}
            item={item}
            update={api.update}
            categories={api.categories}
          />
        ))}
      </ul>
    </div>
  );
}
