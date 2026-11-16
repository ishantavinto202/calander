import { z } from "zod";
import {
  fieldSchema,
  trackerKinds,
  colors,
  icons,
} from "@/features/trackers/validation";

const id = z.uuid();
const date = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Choose a valid date")
  .refine((value) => {
    const parsed = new Date(`${value}T12:00:00Z`);
    return (
      !Number.isNaN(parsed.getTime()) &&
      parsed.toISOString().slice(0, 10) === value
    );
  }, "Choose a valid date");
const time = z
  .string()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use a 24-hour time such as 08:30");

export const pauseRangeSchema = z.object({ start: date, end: date.nullable() });
export type PauseRange = z.infer<typeof pauseRangeSchema>;

export const scheduleSnapshotSchema = z.object({
  trackerName: z.string().min(1).max(80),
  trackerKind: z.enum(trackerKinds),
  trackerIcon: z.enum(icons),
  trackerColor: z.enum(colors),
  fields: z.array(fieldSchema).max(50),
});
export type ScheduleSnapshot = z.infer<typeof scheduleSnapshotSchema>;

export const scheduleCommandSchema = z.discriminatedUnion("op", [
  z
    .object({
      op: z.literal("saveSchedule"),
      trackerId: id,
      scheduleId: id.optional(),
      version: z.number().int().min(0),
      effectiveDate: date,
      startDate: date,
      endDate: date.nullable(),
      weekdays: z
        .array(z.number().int().min(0).max(6))
        .min(1, "Choose at least one weekday")
        .max(7)
        .refine(
          (items) => new Set(items).size === items.length,
          "Weekdays must be unique",
        ),
      times: z
        .array(time)
        .min(1, "Add at least one time")
        .max(12)
        .refine(
          (items) => new Set(items).size === items.length,
          "Times must be unique",
        ),
    })
    .refine((value) => !value.endDate || value.endDate >= value.startDate, {
      path: ["endDate"],
      message: "End date must be on or after the start date",
    }),
  z.object({
    op: z.literal("pauseSchedule"),
    scheduleId: id,
    version: z.number().int().positive(),
    date,
  }),
  z.object({
    op: z.literal("resumeSchedule"),
    scheduleId: id,
    version: z.number().int().positive(),
    date,
  }),
]);

const value = z.union([z.boolean(), z.number().finite(), z.string().max(500)]);
export const entryCommandSchema = z.discriminatedUnion("op", [
  z.object({
    op: z.literal("saveEntry"),
    entryId: id.optional(),
    version: z.number().int().min(0),
    scheduleId: id,
    dueDate: date,
    dueTime: time,
    status: z.enum(["completed", "skipped"]),
    occurredAt: z.iso.datetime().nullable(),
    notes: z.string().trim().max(1000),
    values: z.record(id, value),
  }),
  z.object({
    op: z.literal("undoEntry"),
    entryId: id,
    version: z.number().int().positive(),
  }),
]);

export type ScheduleCommand = z.infer<typeof scheduleCommandSchema>;
export type EntryCommand = z.infer<typeof entryCommandSchema>;

export function isDateScheduled(
  schedule: {
    validFrom: string;
    validTo: string | null;
    startDate: string;
    endDate: string | null;
    weekdays: number[];
    pauses: PauseRange[];
  },
  dateKey: string,
) {
  if (
    dateKey < schedule.validFrom ||
    (schedule.validTo && dateKey > schedule.validTo) ||
    dateKey < schedule.startDate ||
    (schedule.endDate && dateKey > schedule.endDate)
  )
    return false;
  const weekday = new Date(`${dateKey}T12:00:00Z`).getUTCDay();
  if (!schedule.weekdays.includes(weekday)) return false;
  return !schedule.pauses.some(
    (pause) => dateKey >= pause.start && (!pause.end || dateKey < pause.end),
  );
}

export function validateFieldValues(
  fields: ScheduleSnapshot["fields"],
  values: Record<string, boolean | number | string>,
) {
  for (const [fieldId, value] of Object.entries(values)) {
    const field = fields.find((item) => item.id === fieldId && !item.archived);
    if (!field)
      return "A field changed or is no longer available. Reload and try again.";
    if (
      (field.type === "checkbox" && typeof value !== "boolean") ||
      ((field.type === "number" || field.type === "duration") &&
        (typeof value !== "number" || !Number.isFinite(value))) ||
      (field.type === "text" && typeof value !== "string")
    )
      return `The value for “${field.label}” has the wrong type.`;
    if (field.type === "duration" && typeof value === "number" && value < 0)
      return `“${field.label}” cannot be negative.`;
  }
  return null;
}
