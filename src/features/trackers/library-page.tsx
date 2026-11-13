import { PageHeader } from "@/components/layout/page-header";
import { requireUser } from "@/server/current-user";
import { getTrackerData } from "./data";
import { TrackerManager } from "./manager";

export async function TrackerLibraryPage({
  kind,
}: {
  kind?: "medication" | "gym";
}) {
  const user = await requireUser();
  const data = await getTrackerData(user.id);
  return (
    <>
      <PageHeader
        title={
          kind === "medication"
            ? "Medications"
            : kind === "gym"
              ? "Gym"
              : "Trackers"
        }
        description="Organize what you want to track with custom fields and tags."
      />
      <TrackerManager data={data} kind={kind} />
    </>
  );
}
