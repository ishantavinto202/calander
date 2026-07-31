import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { logoutAction } from "@/features/auth/actions";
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
          <form action={logoutAction}>
            <Button type="submit" variant="ghost" className="border">
              Log out
            </Button>
          </form>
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
            <dt className="text-muted text-sm">Timezone</dt>
            <dd className="text-secondary mt-1 font-medium">Not configured</dd>
          </div>
          <div>
            <dt className="text-muted text-sm">Currency</dt>
            <dd className="text-secondary mt-1 font-medium">Not configured</dd>
          </div>
        </dl>
      </Card>
    </>
  );
}
