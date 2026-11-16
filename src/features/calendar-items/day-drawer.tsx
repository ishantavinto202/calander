"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowDown, ArrowUp, Lock, LockOpen, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  categoryMeta,
  itemCategories,
  itemPriorities,
  type CalendarDayItem,
  type DayNote,
} from "@/types/calendar";
import { CategoryManager } from "./category-manager";
import { ItemRow } from "./item-row";
import type { DayItems } from "./use-day-items";

const selectClass =
  "bg-card focus-visible:ring-completion-ring h-7 rounded-md border px-1.5 text-xs capitalize outline-none focus-visible:ring-2";

export function DayDrawer({
  date,
  label,
  items,
  note,
  api,
  onClose,
}: {
  date: string;
  label: string;
  items: CalendarDayItem[];
  note: DayNote | undefined;
  api: DayItems;
  onClose: (restoreFocus: boolean) => void;
}) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const [title, setTitle] = useState("");
  const [noteDraft, setNoteDraft] = useState<string | null>(null);
  const done = items.filter((item) => item.isCompleted).length;
  const allLocked = items.length > 0 && items.every((item) => item.isLocked);

  const panelRef = useRef<HTMLElement>(null);
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  // Focus the close button once, when the drawer opens.
  useEffect(() => {
    closeRef.current?.focus();
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onCloseRef.current(true);
    };
    const onPointerDown = (event: PointerEvent) => {
      if (!panelRef.current?.contains(event.target as Node))
        onCloseRef.current(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, []);

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!title.trim()) return;
    void api.add(date, title);
    setTitle("");
  }

  function toggleAll() {
    for (const item of items)
      if (item.isLocked === allLocked)
        void api.update(item.id, { isLocked: !allLocked });
  }

  return (
    <>
      <div
        aria-hidden="true"
        className="bg-background/70 fixed inset-0 z-30 sm:hidden"
      />
      <aside
        ref={panelRef}
        role="dialog"
        aria-label={`Day focus: ${label}`}
        className="bg-card fixed inset-x-0 bottom-0 z-40 flex max-h-[85dvh] flex-col rounded-t-2xl border-t shadow-xl sm:inset-x-auto sm:inset-y-0 sm:right-0 sm:max-h-none sm:w-[26rem] sm:rounded-none sm:border-t-0 sm:border-l"
      >
        <div
          aria-hidden="true"
          className="bg-border mx-auto mt-2 h-1 w-10 shrink-0 rounded-full sm:hidden"
        />
        <header className="space-y-3 border-b p-4">
          <div className="flex items-start justify-between gap-3">
            <h2 className="text-lg font-semibold">{label}</h2>
            <button
              ref={closeRef}
              type="button"
              aria-label="Close day focus"
              onClick={() => onClose(true)}
              className="text-secondary hover:bg-elevated hover:text-foreground focus-visible:ring-completion-ring -mt-1 -mr-2 grid size-9 place-items-center rounded-lg outline-none focus-visible:ring-2"
            >
              <X className="size-5" aria-hidden="true" />
            </button>
          </div>
          <div>
            <div className="text-secondary mb-1 flex justify-between text-xs">
              <span>
                {done} / {items.length} completed
              </span>
            </div>
            <div
              role="progressbar"
              aria-label="Completion"
              aria-valuemin={0}
              aria-valuemax={items.length}
              aria-valuenow={done}
              className="bg-elevated h-2 overflow-hidden rounded-full"
            >
              <div
                className="bg-medication-gym-complete h-full transition-[width]"
                style={{
                  width: items.length
                    ? `${(done / items.length) * 100}%`
                    : "0%",
                }}
              />
            </div>
          </div>
        </header>

        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-4">
          {api.error && (
            <p
              role="alert"
              className="text-missed bg-elevated flex items-center justify-between gap-2 rounded-lg px-3 py-2 text-sm"
            >
              {api.error}
              <button
                type="button"
                onClick={api.clearError}
                className="underline"
              >
                Dismiss
              </button>
            </p>
          )}
          <section aria-label="Checklist" className="space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-medium">Checklist</h3>
              {items.length > 0 && (
                <button
                  type="button"
                  onClick={toggleAll}
                  className="text-secondary hover:text-foreground focus-visible:ring-completion-ring flex items-center gap-1 rounded text-xs outline-none focus-visible:ring-2"
                >
                  {allLocked ? (
                    <LockOpen className="size-3.5" aria-hidden="true" />
                  ) : (
                    <Lock className="size-3.5" aria-hidden="true" />
                  )}
                  {allLocked ? "Unlock all" : "Lock all"}
                </button>
              )}
            </div>
            {items.length === 0 && (
              <p className="text-muted text-sm">
                Nothing planned for this day.
              </p>
            )}
            <ul className="space-y-1">
              {items.map((item, index) => (
                <ItemRow
                  key={item.id}
                  item={item}
                  update={api.update}
                  categories={api.categories}
                  size="comfortable"
                  extra={
                    <>
                      <select
                        aria-label={`Priority for “${item.title}”`}
                        value={item.priority ?? ""}
                        disabled={item.isLocked}
                        onChange={(event) =>
                          void api.update(item.id, {
                            priority:
                              (event.target
                                .value as CalendarDayItem["priority"]) || null,
                          })
                        }
                        className={selectClass}
                      >
                        <option value="">No priority</option>
                        {itemPriorities.map((value) => (
                          <option key={value} value={value}>
                            {value}
                          </option>
                        ))}
                      </select>
                      <select
                        aria-label={`Category for “${item.title}”`}
                        value={item.category}
                        disabled={item.isLocked}
                        onChange={(event) =>
                          void api.update(item.id, {
                            category: event.target
                              .value as CalendarDayItem["category"],
                          })
                        }
                        className={selectClass}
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
                      <span className="ml-auto flex items-center">
                        <button
                          type="button"
                          aria-label={`Move “${item.title}” up`}
                          disabled={index === 0}
                          onClick={() => void api.move(date, item.id, -1)}
                          className="text-muted hover:text-foreground focus-visible:ring-completion-ring grid size-6 place-items-center rounded outline-none focus-visible:ring-2 disabled:opacity-30"
                        >
                          <ArrowUp className="size-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          aria-label={`Move “${item.title}” down`}
                          disabled={index === items.length - 1}
                          onClick={() => void api.move(date, item.id, 1)}
                          className="text-muted hover:text-foreground focus-visible:ring-completion-ring grid size-6 place-items-center rounded outline-none focus-visible:ring-2 disabled:opacity-30"
                        >
                          <ArrowDown className="size-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          aria-label={`Delete “${item.title}”`}
                          disabled={item.isLocked}
                          onClick={() => void api.remove(item.id)}
                          className="text-muted hover:text-missed focus-visible:ring-completion-ring grid size-6 place-items-center rounded outline-none focus-visible:ring-2 disabled:opacity-30"
                        >
                          <Trash2 className="size-3.5" aria-hidden="true" />
                        </button>
                      </span>
                    </>
                  }
                />
              ))}
            </ul>
            <form onSubmit={submit} className="space-y-2">
              <div className="flex gap-2">
                <label className="sr-only" htmlFor="drawer-new-item">
                  New item
                </label>
                <input
                  id="drawer-new-item"
                  value={title}
                  maxLength={120}
                  placeholder="Add an item and press Enter"
                  onChange={(event) => setTitle(event.target.value)}
                  className="bg-card focus-visible:ring-completion-ring h-10 min-w-0 flex-1 rounded-lg border px-3 text-sm outline-none focus-visible:ring-2"
                />
                <Button type="submit" disabled={!title.trim()}>
                  Add
                </Button>
              </div>
              <div className="flex items-center gap-2">
                <label
                  htmlFor="drawer-new-category"
                  className="text-secondary text-xs"
                >
                  Category for new items
                </label>
                <select
                  id="drawer-new-category"
                  value={api.lastCategory}
                  onChange={(event) => api.setLastCategory(event.target.value)}
                  className={selectClass}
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
            </form>
          </section>

          <CategoryManager api={api} />

          <section aria-label="Day notes" className="space-y-2">
            <h3 className="text-sm font-medium">
              <label htmlFor="drawer-note">Notes</label>
            </h3>
            <textarea
              id="drawer-note"
              key={date}
              rows={5}
              maxLength={5000}
              value={noteDraft ?? note?.body ?? ""}
              placeholder="Scratchpad for this day…"
              onChange={(event) => setNoteDraft(event.target.value)}
              onBlur={() => {
                if (noteDraft !== null && noteDraft !== (note?.body ?? ""))
                  void api.saveNote(date, noteDraft);
                setNoteDraft(null);
              }}
              className="bg-card focus-visible:ring-completion-ring w-full resize-y rounded-lg border p-3 text-sm outline-none focus-visible:ring-2"
            />
          </section>
        </div>
      </aside>
    </>
  );
}
