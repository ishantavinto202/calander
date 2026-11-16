import { z } from "zod";
import { itemCategories, itemPriorities } from "@/types/calendar";

const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Invalid date");
const id = z.uuid();
const version = z.number().int().min(1);
const categoryKey = z.string().min(1).max(64);
const categoryName = z.string().trim().min(1, "A name is required").max(30);
const title = z.string().trim().min(1, "A title is required").max(120);
const time = z
  .string()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use HH:mm")
  .nullable();

export const rangeSchema = z
  .object({ from: date, to: date })
  .refine(
    ({ from, to }) =>
      from <= to && Date.parse(to) - Date.parse(from) <= 62 * 864e5,
    "Invalid date range",
  );

export const historyRangeSchema = z
  .object({ from: date, to: date })
  .refine(
    ({ from, to }) =>
      from <= to && Date.parse(to) - Date.parse(from) <= 400 * 864e5,
    "Invalid date range",
  );

export const createItemSchema = z.object({
  id: id.optional(),
  date,
  title,
  category: categoryKey.default("task"),
  priority: z.enum(itemPriorities).nullable().default(null),
  time: time.default(null),
});

export const updateItemSchema = z.object({
  id,
  version,
  title: title.optional(),
  isCompleted: z.boolean().optional(),
  isLocked: z.boolean().optional(),
  category: categoryKey.optional(),
  priority: z.enum(itemPriorities).nullable().optional(),
  time: time.optional(),
});

export const deleteItemSchema = z.object({ id });

export const reorderItemsSchema = z.object({
  date,
  orderedIds: z.array(id).min(1).max(200),
});

export const saveNoteSchema = z.object({
  date,
  version: z.number().int().min(0),
  body: z.string().max(5000),
});

export type CreateItemInput = z.infer<typeof createItemSchema>;
export type UpdateItemInput = z.infer<typeof updateItemSchema>;

export const createCategorySchema = z.object({
  id: id.optional(),
  name: categoryName,
  color: z.enum(itemCategories),
});
export const updateCategorySchema = z.object({
  id,
  version,
  name: categoryName.optional(),
  color: z.enum(itemCategories).optional(),
});
export const deleteCategorySchema = z.object({ id });
