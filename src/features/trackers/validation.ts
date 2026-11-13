import { z } from "zod";

export const colors = [
  "blue",
  "green",
  "purple",
  "orange",
  "pink",
  "slate",
] as const;
export const icons = [
  "check",
  "pill",
  "dumbbell",
  "book",
  "droplet",
  "heart",
] as const;
export const fieldTypes = ["checkbox", "number", "duration", "text"] as const;
export const trackerKinds = ["medication", "gym", "custom"] as const;
const id = z.uuid();
const name = z.string().trim().min(1, "A name is required").max(80);
const color = z.enum(colors);
export const fieldSchema = z.object({
  id,
  label: name,
  type: z.enum(fieldTypes),
  archived: z.boolean(),
});
export type TrackerField = z.infer<typeof fieldSchema>;
export const saveTrackerSchema = z.object({
  op: z.literal("saveTracker"),
  id: id.optional(),
  version: z.number().int().min(0),
  name,
  description: z.string().trim().max(300),
  kind: z.enum(trackerKinds),
  icon: z.enum(icons),
  color,
  fields: z
    .array(fieldSchema)
    .max(50)
    .refine(
      (fields) =>
        new Set(fields.map((field) => field.id)).size === fields.length,
      "Field IDs must be unique",
    ),
  tagIds: z
    .array(id)
    .max(30)
    .refine((ids) => new Set(ids).size === ids.length, "Tags must be unique"),
});
export const commandSchema = z.discriminatedUnion("op", [
  saveTrackerSchema,
  z.object({
    op: z.literal("archiveTracker"),
    id,
    version: z.number().int().positive(),
    archived: z.boolean(),
  }),
  z.object({
    op: z.literal("deleteTracker"),
    id,
    version: z.number().int().positive(),
    confirmation: name,
  }),
  z.object({
    op: z.literal("deleteField"),
    id,
    version: z.number().int().positive(),
    fieldId: id,
    confirmation: name,
  }),
  z.object({
    op: z.literal("saveTag"),
    id: id.optional(),
    name: z.string().trim().min(1).max(40),
    color,
  }),
  z.object({
    op: z.literal("deleteTag"),
    id,
    confirmation: z.string().trim().min(1).max(40),
  }),
  z.object({
    op: z.literal("mergeTags"),
    sourceId: id,
    targetId: id,
    confirmation: z.string().trim().min(1).max(40),
  }),
]);
export type TrackerCommand = z.infer<typeof commandSchema>;

export function validateFieldChanges(
  before: TrackerField[],
  after: TrackerField[],
) {
  for (const field of before) {
    const replacement = after.find((item) => item.id === field.id);
    if (!replacement)
      return "Archive fields to keep their history, or use the separate permanent-delete action.";
    if (replacement.type !== field.type)
      return "A saved field’s type cannot change. Archive it and add a new field instead.";
  }
  return null;
}
