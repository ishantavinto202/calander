"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import {
  itemCategories,
  type CalendarDayItem,
  type CustomCategory,
  type DayNote,
} from "@/types/calendar";
import {
  addCategory,
  addItem,
  editCategory,
  editItem,
  getItemsInRange,
  removeCategory,
  removeItem,
  reorderDay,
  saveDayNote,
} from "./actions";
import type { UpdateItemInput } from "./validation";

const LAST_CATEGORY_KEY = "last-item-category";
const lastCategoryListeners = new Set<() => void>();

function readLastCategory() {
  try {
    return localStorage.getItem(LAST_CATEGORY_KEY) ?? "task";
  } catch {
    return "task";
  }
}

function writeLastCategory(value: string) {
  try {
    localStorage.setItem(LAST_CATEGORY_KEY, value);
  } catch {
    /* storage unavailable: the choice just won't be remembered */
  }
  lastCategoryListeners.forEach((listener) => listener());
}

type Patch = Omit<UpdateItemInput, "id" | "version">;

// Keep optimistic edits that are still waiting behind this response.
function pendingFields(
  current: CalendarDayItem,
  saved: CalendarDayItem,
): Partial<CalendarDayItem> {
  const keep: Partial<CalendarDayItem> = {};
  for (const key of [
    "title",
    "isCompleted",
    "isLocked",
    "category",
    "priority",
    "time",
  ] as const) {
    if (current[key] !== saved[key])
      Object.assign(keep, { [key]: current[key] });
  }
  return keep;
}

export function useDayItems(from: string, to: string) {
  const [items, setItems] = useState<CalendarDayItem[]>([]);
  const [notes, setNotes] = useState<DayNote[]>([]);
  const [categories, setCategories] = useState<CustomCategory[]>([]);
  const [error, setError] = useState<string | null>(null);
  const stored = useSyncExternalStore(
    (update) => {
      lastCategoryListeners.add(update);
      return () => {
        lastCategoryListeners.delete(update);
      };
    },
    readLastCategory,
    () => "task",
  );
  // A remembered custom category may have been deleted since.
  const lastCategory =
    (itemCategories as readonly string[]).includes(stored) ||
    categories.some((category) => category.id === stored)
      ? stored
      : "task";
  const itemsRef = useRef(items);
  const queue = useRef(new Map<string, Promise<unknown>>());

  useEffect(() => {
    itemsRef.current = items;
  }, [items]);

  useEffect(() => {
    if (!from || !to) return;
    let cancelled = false;
    getItemsInRange({ from, to }).then((result) => {
      if (cancelled) return;
      if ("error" in result) return setError(result.error);
      setError(null);
      setItems(result.items);
      setNotes(result.notes);
      setCategories(result.categories);
    });
    return () => {
      cancelled = true;
    };
  }, [from, to]);

  const replace = useCallback((next: CalendarDayItem) => {
    setItems((current) =>
      current.map((item) => (item.id === next.id ? next : item)),
    );
  }, []);

  const add = useCallback(
    async (
      date: string,
      title: string,
      extra: Partial<
        Pick<CalendarDayItem, "category" | "priority" | "time">
      > = {},
    ) => {
      const trimmed = title.trim();
      if (!trimmed) return;
      const id = crypto.randomUUID();
      const position =
        Math.max(
          -1,
          ...itemsRef.current
            .filter((item) => item.date === date)
            .map((item) => item.position),
        ) + 1;
      const optimistic: CalendarDayItem = {
        id,
        date,
        title: trimmed,
        isCompleted: false,
        isLocked: false,
        category: extra.category ?? lastCategory,
        priority: extra.priority ?? null,
        time: extra.time ?? null,
        position,
        version: 1,
      };
      setItems((current) => [...current, optimistic]);
      const result = await addItem({
        id,
        date,
        title: trimmed,
        category: extra.category ?? lastCategory,
        ...extra,
      });
      if ("error" in result) {
        setItems((current) => current.filter((item) => item.id !== id));
        setError(result.error);
      } else replace(result.item);
    },
    [replace, lastCategory],
  );

  const update = useCallback(
    async (id: string, patch: Patch) => {
      const before = itemsRef.current.find((item) => item.id === id);
      if (!before) return;
      setItems((current) =>
        current.map((item) => (item.id === id ? { ...item, ...patch } : item)),
      );
      const run = async () => {
        const latest = itemsRef.current.find((item) => item.id === id);
        if (!latest) return;
        const result = await editItem({
          id,
          version: latest.version,
          ...patch,
        });
        if ("error" in result) {
          replace({
            ...latest,
            ...Object.fromEntries(
              Object.keys(patch).map((key) => [
                key,
                before[key as keyof CalendarDayItem],
              ]),
            ),
          });
          setError(result.error);
        } else {
          setError(null);
          setItems((current) =>
            current.map((item) =>
              item.id === id
                ? { ...result.item, ...pendingFields(item, result.item) }
                : item,
            ),
          );
        }
      };
      const previous = queue.current.get(id) ?? Promise.resolve();
      const next = previous.then(run, run);
      queue.current.set(id, next);
      await next;
    },
    [replace],
  );

  const remove = useCallback(async (id: string) => {
    const before = itemsRef.current.find((item) => item.id === id);
    if (!before) return;
    setItems((current) => current.filter((item) => item.id !== id));
    const result = await removeItem({ id });
    if ("error" in result) {
      setItems((current) => [...current, before]);
      setError(result.error);
    }
  }, []);

  const move = useCallback(async (date: string, id: string, by: -1 | 1) => {
    const day = itemsRef.current
      .filter((item) => item.date === date)
      .sort((a, b) => a.position - b.position);
    const index = day.findIndex((item) => item.id === id);
    const target = index + by;
    if (index < 0 || target < 0 || target >= day.length) return;
    const reordered = [...day];
    [reordered[index], reordered[target]] = [
      reordered[target],
      reordered[index],
    ];
    const positions = new Map(reordered.map((item, i) => [item.id, i]));
    const previous = itemsRef.current;
    setItems((current) =>
      current.map((item) =>
        positions.has(item.id)
          ? { ...item, position: positions.get(item.id)! }
          : item,
      ),
    );
    const result = await reorderDay({
      date,
      orderedIds: reordered.map((item) => item.id),
    });
    if ("error" in result) {
      setItems(previous);
      setError(result.error);
    }
  }, []);

  const saveNote = useCallback(
    async (date: string, body: string) => {
      const existing = notes.find((note) => note.date === date);
      const result = await saveDayNote({
        date,
        body,
        version: existing?.version ?? 0,
      });
      if ("error" in result) return setError(result.error);
      setError(null);
      setNotes((current) => [
        ...current.filter((note) => note.date !== date),
        result.note,
      ]);
    },
    [notes],
  );

  const createCategory = useCallback(
    async (name: string, color: CustomCategory["color"]) => {
      const result = await addCategory({ name, color });
      if ("error" in result) {
        setError(result.error);
        return null;
      }
      setError(null);
      setCategories((current) => [...current, result.category]);
      return result.category;
    },
    [],
  );

  const updateCategory = useCallback(
    async (
      category: CustomCategory,
      patch: Partial<Pick<CustomCategory, "name" | "color">>,
    ) => {
      const result = await editCategory({
        id: category.id,
        version: category.version,
        ...patch,
      });
      if ("error" in result) return setError(result.error);
      setError(null);
      setCategories((current) =>
        current.map((entry) =>
          entry.id === category.id ? result.category : entry,
        ),
      );
    },
    [],
  );

  const deleteCategory = useCallback(async (id: string) => {
    const result = await removeCategory({ id });
    if ("error" in result) return setError(result.error);
    setError(null);
    setCategories((current) => current.filter((entry) => entry.id !== id));
    setItems((current) =>
      current.map((item) =>
        item.category === id ? { ...item, category: "other" } : item,
      ),
    );
  }, []);

  return {
    items,
    notes,
    categories,
    lastCategory,
    setLastCategory: writeLastCategory,
    createCategory,
    updateCategory,
    deleteCategory,
    error,
    clearError: () => setError(null),
    add,
    update,
    remove,
    move,
    saveNote,
  };
}

export type DayItems = ReturnType<typeof useDayItems>;
