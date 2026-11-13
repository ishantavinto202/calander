"use server";

import { revalidatePath } from "next/cache";
import { dateKey } from "@/features/calendar/dates";
import { requireUser } from "@/server/current-user";
import { entryCommandSchema, scheduleCommandSchema } from "./validation";
import { mutateEntry, mutateSchedule, ScheduleInputError } from "./data";

export async function updateSchedule(input: unknown) {
  const user = await requireUser();
  const result = scheduleCommandSchema.safeParse(input);
  if (!result.success)
    return {
      error: result.error.issues.map((issue) => issue.message).join(". "),
    };
  const today = dateKey(new Date(), user.timezone);
  if (result.data.op !== "saveSchedule" && result.data.date !== today)
    return { error: "Pause and resume changes take effect today." };
  if (result.data.op === "saveSchedule" && result.data.effectiveDate !== today)
    return { error: "Schedule changes take effect today." };
  try {
    await mutateSchedule(user.id, result.data);
  } catch (error) {
    if (error instanceof ScheduleInputError) return { error: error.message };
    console.error("Schedule update failed.");
    return { error: "Couldn’t save the schedule. Please try again." };
  }
  revalidatePath("/today");
  return {};
}

export async function updateEntry(input: unknown) {
  const user = await requireUser();
  const result = entryCommandSchema.safeParse(input);
  if (!result.success)
    return {
      error: result.error.issues.map((issue) => issue.message).join(". "),
    };
  const today = dateKey(new Date(), user.timezone);
  if (result.data.op === "saveEntry" && result.data.dueDate > today)
    return { error: "Future scheduled items cannot be logged yet." };
  try {
    await mutateEntry(user.id, result.data);
  } catch (error) {
    if (error instanceof ScheduleInputError) return { error: error.message };
    console.error("Entry update failed.");
    return { error: "Couldn’t save the entry. Please try again." };
  }
  revalidatePath("/today");
  return {};
}
