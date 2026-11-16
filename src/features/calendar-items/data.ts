import { and, asc, eq, gte, lte, max, sql } from "drizzle-orm";
import { db } from "@/db";
import { calendarItem, dayNote, itemCategory } from "@/db/schema";
import {
  itemCategories,
  type CalendarDayItem,
  type CustomCategory,
  type DayNote,
  type HistoryItem,
} from "@/types/calendar";
import type { CreateItemInput, UpdateItemInput } from "./validation";
import type { z } from "zod";
import type { createCategorySchema, updateCategorySchema } from "./validation";

export class ItemInputError extends Error {}

type ItemRow = typeof calendarItem.$inferSelect;

function toItem(row: ItemRow): CalendarDayItem {
  return {
    id: row.id,
    date: row.date,
    title: row.title,
    isCompleted: row.isCompleted,
    isLocked: row.isLocked,
    category: row.category,
    priority: row.priority,
    time: row.time,
    position: row.position,
    version: row.version,
  };
}

export async function listRange(userId: string, from: string, to: string) {
  const [items, notes] = await Promise.all([
    db
      .select()
      .from(calendarItem)
      .where(
        and(
          eq(calendarItem.userId, userId),
          gte(calendarItem.date, from),
          lte(calendarItem.date, to),
        ),
      )
      .orderBy(
        asc(calendarItem.date),
        asc(calendarItem.position),
        asc(calendarItem.createdAt),
      ),
    db
      .select()
      .from(dayNote)
      .where(
        and(
          eq(dayNote.userId, userId),
          gte(dayNote.date, from),
          lte(dayNote.date, to),
        ),
      ),
  ]);
  return {
    items: items.map(toItem),
    notes: notes.map((note): DayNote => ({
      date: note.date,
      body: note.body,
      version: note.version,
    })),
  };
}

export async function createItem(userId: string, input: CreateItemInput) {
  await assertCategoryUsable(userId, input.category);
  const [last] = await db
    .select({ position: max(calendarItem.position) })
    .from(calendarItem)
    .where(
      and(eq(calendarItem.userId, userId), eq(calendarItem.date, input.date)),
    );
  const [row] = await db
    .insert(calendarItem)
    .values({
      id: input.id ?? crypto.randomUUID(),
      userId,
      date: input.date,
      title: input.title,
      category: input.category,
      priority: input.priority,
      time: input.time,
      position: (last?.position ?? -1) + 1,
    })
    .returning();
  return toItem(row);
}

export async function updateItem(userId: string, input: UpdateItemInput) {
  const [current] = await db
    .select()
    .from(calendarItem)
    .where(and(eq(calendarItem.userId, userId), eq(calendarItem.id, input.id)));
  if (!current) throw new ItemInputError("This item no longer exists.");
  if (input.category !== undefined)
    await assertCategoryUsable(userId, input.category);
  const editsContent =
    input.title !== undefined ||
    input.category !== undefined ||
    input.priority !== undefined ||
    input.time !== undefined;
  if (current.isLocked && editsContent && input.isLocked !== false)
    throw new ItemInputError("Unlock this item to edit it.");
  const [row] = await db
    .update(calendarItem)
    .set({
      ...(input.title !== undefined && { title: input.title }),
      ...(input.isCompleted !== undefined && {
        isCompleted: input.isCompleted,
      }),
      ...(input.isLocked !== undefined && { isLocked: input.isLocked }),
      ...(input.category !== undefined && { category: input.category }),
      ...(input.priority !== undefined && { priority: input.priority }),
      ...(input.time !== undefined && { time: input.time }),
      version: sql`${calendarItem.version} + 1`,
      updatedAt: new Date(),
    })
    .where(
      and(
        eq(calendarItem.userId, userId),
        eq(calendarItem.id, input.id),
        eq(calendarItem.version, input.version),
      ),
    )
    .returning();
  if (!row)
    throw new ItemInputError("This item changed elsewhere. Reload and retry.");
  return toItem(row);
}

export async function deleteItem(userId: string, id: string) {
  const [current] = await db
    .select({ isLocked: calendarItem.isLocked })
    .from(calendarItem)
    .where(and(eq(calendarItem.userId, userId), eq(calendarItem.id, id)));
  if (!current) return;
  if (current.isLocked)
    throw new ItemInputError("Unlock this item to delete it.");
  await db
    .delete(calendarItem)
    .where(and(eq(calendarItem.userId, userId), eq(calendarItem.id, id)));
}

export async function reorderItems(
  userId: string,
  date: string,
  orderedIds: string[],
) {
  const [first, ...rest] = orderedIds.map((id, position) =>
    db
      .update(calendarItem)
      .set({ position, updatedAt: new Date() })
      .where(
        and(
          eq(calendarItem.userId, userId),
          eq(calendarItem.date, date),
          eq(calendarItem.id, id),
        ),
      ),
  );
  await db.batch([first, ...rest]);
}

export async function saveNote(
  userId: string,
  date: string,
  body: string,
  version: number,
) {
  if (version === 0) {
    const [row] = await db
      .insert(dayNote)
      .values({ userId, date, body })
      .onConflictDoNothing()
      .returning();
    if (!row)
      throw new ItemInputError(
        "This note changed elsewhere. Reload and retry.",
      );
    return { date, body: row.body, version: row.version } satisfies DayNote;
  }
  const [row] = await db
    .update(dayNote)
    .set({ body, version: sql`${dayNote.version} + 1`, updatedAt: new Date() })
    .where(
      and(
        eq(dayNote.userId, userId),
        eq(dayNote.date, date),
        eq(dayNote.version, version),
      ),
    )
    .returning();
  if (!row)
    throw new ItemInputError("This note changed elsewhere. Reload and retry.");
  return { date, body: row.body, version: row.version } satisfies DayNote;
}

export async function listHistory(userId: string, from: string, to: string) {
  const rows = await db
    .select({
      id: calendarItem.id,
      date: calendarItem.date,
      title: calendarItem.title,
      category: calendarItem.category,
      isCompleted: calendarItem.isCompleted,
    })
    .from(calendarItem)
    .where(
      and(
        eq(calendarItem.userId, userId),
        gte(calendarItem.date, from),
        lte(calendarItem.date, to),
      ),
    )
    .orderBy(asc(calendarItem.date), asc(calendarItem.position))
    .limit(20000);
  return rows satisfies HistoryItem[];
}

function postgresCode(error: unknown): string | undefined {
  if (!error || typeof error !== "object") return undefined;
  const value = error as { code?: string; cause?: unknown };
  return value.code ?? postgresCode(value.cause);
}

const toCategory = (row: typeof itemCategory.$inferSelect): CustomCategory => ({
  id: row.id,
  name: row.name,
  color: row.color,
  version: row.version,
});

export async function listCategories(userId: string) {
  const rows = await db
    .select()
    .from(itemCategory)
    .where(eq(itemCategory.userId, userId))
    .orderBy(asc(itemCategory.createdAt));
  return rows.map(toCategory);
}

/** An item may use a built-in category or one of this user's own. */
export async function assertCategoryUsable(userId: string, key: string) {
  if ((itemCategories as readonly string[]).includes(key)) return;
  const [row] = await db
    .select({ id: itemCategory.id })
    .from(itemCategory)
    .where(and(eq(itemCategory.userId, userId), eq(itemCategory.id, key)));
  if (!row) throw new ItemInputError("That category no longer exists.");
}

export async function createCategory(
  userId: string,
  input: z.infer<typeof createCategorySchema>,
) {
  try {
    const [row] = await db
      .insert(itemCategory)
      .values({
        id: input.id ?? crypto.randomUUID(),
        userId,
        name: input.name,
        color: input.color,
      })
      .returning();
    return toCategory(row);
  } catch (error) {
    if (postgresCode(error) === "23505")
      throw new ItemInputError("You already have a category with that name.");
    throw error;
  }
}

export async function updateCategory(
  userId: string,
  input: z.infer<typeof updateCategorySchema>,
) {
  try {
    const [row] = await db
      .update(itemCategory)
      .set({
        ...(input.name !== undefined && { name: input.name }),
        ...(input.color !== undefined && { color: input.color }),
        version: sql`${itemCategory.version} + 1`,
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(itemCategory.userId, userId),
          eq(itemCategory.id, input.id),
          eq(itemCategory.version, input.version),
        ),
      )
      .returning();
    if (!row)
      throw new ItemInputError(
        "This category changed elsewhere. Reload and retry.",
      );
    return toCategory(row);
  } catch (error) {
    if (postgresCode(error) === "23505")
      throw new ItemInputError("You already have a category with that name.");
    throw error;
  }
}

/** Items in a deleted category fall back to "Other". */
export async function deleteCategory(userId: string, id: string) {
  await db.batch([
    db
      .update(calendarItem)
      .set({ category: "other", updatedAt: new Date() })
      .where(
        and(eq(calendarItem.userId, userId), eq(calendarItem.category, id)),
      ),
    db
      .delete(itemCategory)
      .where(and(eq(itemCategory.userId, userId), eq(itemCategory.id, id))),
  ]);
}
