import type { Metadata } from "next";
import { Calendar } from "@/features/calendar/calendar";
import { requireUser } from "@/server/current-user";
import { preferencesSchema } from "@/features/settings/preferences";

export const metadata: Metadata = { title: "Calendar" };

export default async function CalendarPage() {
  const user = await requireUser();
  return <Calendar preferences={preferencesSchema.parse(user)} />;
}
