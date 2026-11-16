"use server";

import { requireUser } from "@/server/current-user";
import type {
  CalendarDayItem,
  CustomCategory,
  DayNote,
  HistoryItem,
} from "@/types/calendar";
import {
  createCategory,
  createItem,
  deleteCategory,
  deleteItem,
  ItemInputError,
  listCategories,
  listHistory,
  listRange,
  reorderItems,
  saveNote,
  updateCategory,
  updateItem,
} from "./data";
import {
  createCategorySchema,
  createItemSchema,
  deleteCategorySchema,
  deleteItemSchema,
  historyRangeSchema,
  rangeSchema,
  reorderItemsSchema,
  saveNoteSchema,
  updateCategorySchema,
  updateItemSchema,
} from "./validation";

type Failure = { error: string };

const invalid = (): Failure => ({ error: "That input isn’t valid." });

function failure(error: unknown, what: string): Failure {
  if (error instanceof ItemInputError) return { error: error.message };
  console.error(`${what} failed.`);
  return { error: `Couldn’t ${what}. Please try again.` };
}

export async function getItemsInRange(input: unknown): Promise<
  | {
      items: CalendarDayItem[];
      notes: DayNote[];
      categories: CustomCategory[];
    }
  | Failure
> {
  const user = await requireUser();
  const parsed = rangeSchema.safeParse(input);
  if (!parsed.success) return invalid();
  try {
    const [range, categories] = await Promise.all([
      listRange(user.id, parsed.data.from, parsed.data.to),
      listCategories(user.id),
    ]);
    return { ...range, categories };
  } catch (error) {
    return failure(error, "load your items");
  }
}

export async function addItem(
  input: unknown,
): Promise<{ item: CalendarDayItem } | Failure> {
  const user = await requireUser();
  const parsed = createItemSchema.safeParse(input);
  if (!parsed.success) return invalid();
  try {
    return { item: await createItem(user.id, parsed.data) };
  } catch (error) {
    return failure(error, "add the item");
  }
}

export async function editItem(
  input: unknown,
): Promise<{ item: CalendarDayItem } | Failure> {
  const user = await requireUser();
  const parsed = updateItemSchema.safeParse(input);
  if (!parsed.success) return invalid();
  try {
    return { item: await updateItem(user.id, parsed.data) };
  } catch (error) {
    return failure(error, "save the item");
  }
}

export async function removeItem(
  input: unknown,
): Promise<{ ok: true } | Failure> {
  const user = await requireUser();
  const parsed = deleteItemSchema.safeParse(input);
  if (!parsed.success) return invalid();
  try {
    await deleteItem(user.id, parsed.data.id);
    return { ok: true };
  } catch (error) {
    return failure(error, "delete the item");
  }
}

export async function reorderDay(
  input: unknown,
): Promise<{ ok: true } | Failure> {
  const user = await requireUser();
  const parsed = reorderItemsSchema.safeParse(input);
  if (!parsed.success) return invalid();
  try {
    await reorderItems(user.id, parsed.data.date, parsed.data.orderedIds);
    return { ok: true };
  } catch (error) {
    return failure(error, "reorder the items");
  }
}

export async function saveDayNote(
  input: unknown,
): Promise<{ note: DayNote } | Failure> {
  const user = await requireUser();
  const parsed = saveNoteSchema.safeParse(input);
  if (!parsed.success) return invalid();
  try {
    return {
      note: await saveNote(
        user.id,
        parsed.data.date,
        parsed.data.body,
        parsed.data.version,
      ),
    };
  } catch (error) {
    return failure(error, "save the note");
  }
}

export async function getHistory(
  input: unknown,
): Promise<{ items: HistoryItem[]; categories: CustomCategory[] } | Failure> {
  const user = await requireUser();
  const parsed = historyRangeSchema.safeParse(input);
  if (!parsed.success) return invalid();
  try {
    const [items, categories] = await Promise.all([
      listHistory(user.id, parsed.data.from, parsed.data.to),
      listCategories(user.id),
    ]);
    return { items, categories };
  } catch (error) {
    return failure(error, "load your history");
  }
}

export async function addCategory(
  input: unknown,
): Promise<{ category: CustomCategory } | Failure> {
  const user = await requireUser();
  const parsed = createCategorySchema.safeParse(input);
  if (!parsed.success) return invalid();
  try {
    return { category: await createCategory(user.id, parsed.data) };
  } catch (error) {
    return failure(error, "add the category");
  }
}

export async function editCategory(
  input: unknown,
): Promise<{ category: CustomCategory } | Failure> {
  const user = await requireUser();
  const parsed = updateCategorySchema.safeParse(input);
  if (!parsed.success) return invalid();
  try {
    return { category: await updateCategory(user.id, parsed.data) };
  } catch (error) {
    return failure(error, "save the category");
  }
}

export async function removeCategory(
  input: unknown,
): Promise<{ ok: true } | Failure> {
  const user = await requireUser();
  const parsed = deleteCategorySchema.safeParse(input);
  if (!parsed.success) return invalid();
  try {
    await deleteCategory(user.id, parsed.data.id);
    return { ok: true };
  } catch (error) {
    return failure(error, "delete the category");
  }
}
