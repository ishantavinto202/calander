import { PageHeader } from "@/components/layout/page-header";
import { Card } from "@/components/ui/card";
import { LogoutButton } from "@/features/auth/components/auth-form";
import { PreferencesForm } from "@/features/settings/preferences-form";
import { preferencesSchema } from "@/features/settings/preferences";
import { requireUser } from "@/server/current-user";

export default async function SettingsPage() {
  const user = await requireUser();

  return (
    <>
      <PageHeader
        title="Settings"
        description="Personalize your discipline calendar."
      />
      <Card className="p-6 sm:p-8">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold">Your account</h2>
            <p className="text-secondary mt-1 text-sm">
              Authenticated account details.
            </p>
          </div>
          <LogoutButton />
        </div>
        <dl className="mt-8 grid gap-5 border-t pt-6 sm:grid-cols-2">
          <div>
            <dt className="text-muted text-sm">Name</dt>
            <dd className="mt-1 font-medium">{user.name}</dd>
          </div>
          <div>
            <dt className="text-muted text-sm">Email</dt>
            <dd className="mt-1 font-medium break-all">{user.email}</dd>
          </div>
          <div>
            <dt className="text-muted text-sm">Email status</dt>
            <dd className="text-secondary mt-1 font-medium">Verified</dd>
          </div>
        </dl>
      </Card>
      <Card className="mt-6 p-6 sm:p-8">
        <h2 className="text-lg font-semibold">
          Calendar and regional preferences
        </h2>
        <p className="text-secondary mt-1 text-sm">
          Saved to your account and used across your devices.
        </p>
        <PreferencesForm initial={preferencesSchema.parse(user)} />
      </Card>
    </>
  );
}
