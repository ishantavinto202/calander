import type { Metadata } from "next";
import { InsightsPage } from "@/features/insights/insights-page";
import { preferencesSchema } from "@/features/settings/preferences";
import { requireUser } from "@/server/current-user";

export const metadata: Metadata = { title: "Insights" };

export default async function Page() {
  const user = await requireUser();
  return <InsightsPage preferences={preferencesSchema.parse(user)} />;
}
