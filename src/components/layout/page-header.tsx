import { ThemeToggle } from "@/components/layout/theme-toggle";

type PageHeaderProps = {
  title: string;
  description?: string;
};

export function PageHeader({ title, description }: PageHeaderProps) {
  return (
    <header className="mb-8 flex items-start justify-between gap-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
          {title}
        </h1>
        {description ? (
          <p className="text-secondary mt-1 text-sm sm:text-base">
            {description}
          </p>
        ) : null}
      </div>
      <ThemeToggle />
    </header>
  );
}
