import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/page-header";
import { dateKey } from "@/features/calendar/dates";
import { getDayData } from "@/features/schedules/data";
import { TodayDashboard } from "@/features/schedules/today-dashboard";
import { preferencesSchema } from "@/features/settings/preferences";
import { requireUser } from "@/server/current-user";

export const metadata: Metadata = { title: "Today" };

function validDate(value: string | undefined) {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const parsed = new Date(`${value}T12:00:00Z`);
  return !Number.isNaN(parsed.getTime()) &&
    parsed.toISOString().slice(0, 10) === value
    ? value
    : null;
}

export default async function TodayPage({
  searchParams,
}: {
  searchParams: Promise<{ date?: string }>;
}) {
  const [user, params] = await Promise.all([requireUser(), searchParams]);
  const preferences = preferencesSchema.parse(user);
  const today = dateKey(new Date(), preferences.timezone);
  const selectedDate = validDate(params.date) ?? today;
  const data = await getDayData(user.id, selectedDate);
  return (
    <>
      <PageHeader
        title="Today"
        description="Your medications, workouts, and custom activities in one place."
      />
      <TodayDashboard
        data={data}
        selectedDate={selectedDate}
        today={today}
        preferences={preferences}
      />
    </>
  );
}
