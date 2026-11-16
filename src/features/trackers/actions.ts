"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/server/current-user";
import { commandSchema } from "./validation";
import { mutateTrackerData, TrackerInputError } from "./data";

export async function updateTrackers(
  input: unknown,
): Promise<{ error?: string }> {
  const user = await requireUser();
  const result = commandSchema.safeParse(input);
  if (!result.success)
    return {
      error: result.error.issues.map((issue) => issue.message).join(". "),
    };
  try {
    await mutateTrackerData(user.id, result.data);
  } catch (error) {
    // Application errors above contain no database details. Driver errors may contain SQL or user data.
    if (error instanceof TrackerInputError) return { error: error.message };
    console.error("Tracker update failed.");
    return {
      error:
        "Couldn’t save changes. Tag names must be unique; otherwise try again shortly.",
    };
  }
  for (const path of ["/trackers", "/medications", "/gym"])
    revalidatePath(path);
  return {};
}
