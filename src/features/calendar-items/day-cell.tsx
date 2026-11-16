"use client";

import { useState, type ReactNode } from "react";
import { Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  categoryMeta,
  itemCategories,
  type CalendarDayItem,
} from "@/types/calendar";
import { ItemRow } from "./item-row";
import type { DayItems } from "./use-day-items";

export function DayCell({
  date,
  header,
  items,
  api,
  onOpen,
  className,
}: {
  date: string;
  header: ReactNode;
  items: CalendarDayItem[];
  api: Pick<
    DayItems,
    "add" | "update" | "categories" | "lastCategory" | "setLastCategory"
  >;
  /** Opens this day's checklist card. */
  onOpen: () => void;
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
    <div
      onClick={onOpen}
      className={cn(
        "hover:bg-elevated/40 flex min-h-0 cursor-pointer flex-col transition-colors",
        className,
      )}
    >
      <div className="flex shrink-0 items-center justify-between gap-1 px-1.5 pt-1.5">
        {header}
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            setAdding(true);
          }}
          aria-label={`Add item on ${date}`}
          title="Add item"
          className="text-secondary hover:bg-elevated hover:text-foreground focus-visible:ring-completion-ring flex h-6 shrink-0 items-center gap-0.5 rounded-full border px-1.5 text-xs outline-none focus-visible:ring-2"
        >
          <Plus className="size-3.5" aria-hidden="true" />
          <span className="hidden sm:inline">Add item</span>
        </button>
      </div>
      <ul
        aria-label={`Items for ${date}`}
        tabIndex={items.length > 3 ? 0 : undefined}
        className="mt-2 min-h-0 flex-1 scrollbar-thin space-y-1 overflow-y-auto px-1 pb-1"
      >
        {adding && (
          <li onClick={(event) => event.stopPropagation()}>
            <div
              onBlur={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget))
                  submit();
              }}
              onKeyDown={(event) => {
                if (event.key === "Escape") {
                  setTitle("");
                  setAdding(false);
                }
              }}
              className="space-y-1"
            >
              <input
                autoFocus
                value={title}
                maxLength={120}
                aria-label={`New item for ${date}`}
                placeholder="New item…"
                onChange={(event) => setTitle(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") submit();
                }}
                className="bg-card focus-visible:ring-completion-ring w-full rounded border px-1.5 py-0.5 text-xs outline-none focus-visible:ring-2"
              />
              <select
                aria-label="Category for the new item"
                value={api.lastCategory}
                onChange={(event) => api.setLastCategory(event.target.value)}
                className="bg-card focus-visible:ring-completion-ring w-full rounded border px-1 py-0.5 text-xs outline-none focus-visible:ring-2"
              >
                {api.categories.map((custom) => (
                  <option key={custom.id} value={custom.id}>
                    {custom.name}
                  </option>
                ))}
                {itemCategories.map((value) => (
                  <option key={value} value={value}>
                    {categoryMeta[value].label}
                  </option>
                ))}
              </select>
            </div>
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
