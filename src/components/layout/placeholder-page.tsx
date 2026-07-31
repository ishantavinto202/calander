import { PageHeader } from "@/components/layout/page-header";
import { Card } from "@/components/ui/card";

type PlaceholderPageProps = {
  title: string;
  description: string;
};

export function PlaceholderPage({ title, description }: PlaceholderPageProps) {
  return (
    <>
      <PageHeader title={title} description={description} />
      <Card className="grid min-h-64 place-items-center p-8 text-center">
        <div className="max-w-sm">
          <div className="border-completion-ring bg-elevated mx-auto mb-4 size-10 rounded-full border-4" />
          <h2 className="font-medium">
            Your {title.toLowerCase()} space is ready
          </h2>
          <p className="text-muted mt-2 text-sm leading-6">
            Tracking tools will be added in a later phase.
          </p>
        </div>
      </Card>
    </>
  );
}
