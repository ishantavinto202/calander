"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { user } from "@/db/schema";
import { requireUser } from "@/server/current-user";
import { preferencesSchema } from "./preferences";

export async function savePreferences(
  _state: { error?: string; success?: string },
  form: FormData,
): Promise<{ error?: string; success?: string }> {
  const currentUser = await requireUser();
  const result = preferencesSchema.safeParse({
    ...Object.fromEntries(form),
    weekStartsOn: Number(form.get("weekStartsOn") ?? NaN),
  });
  if (!result.success)
    return {
      error:
        "Check your preferences: " +
        result.error.issues
          .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
          .join("; "),
    };
  try {
    const updated = await db
      .update(user)
      .set(result.data)
      .where(eq(user.id, currentUser.id))
      .returning({ id: user.id });
    if (!updated.length)
      return {
        error: "Your account could not be updated. Please log in again.",
      };
  } catch {
    console.error("Failed to save account preferences.");
    return { error: "Preferences could not be saved. Please try again." };
  }
  revalidatePath("/settings");
  revalidatePath("/calendar");
  return { success: "Preferences saved." };
}
