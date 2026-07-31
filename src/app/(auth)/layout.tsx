import Link from "next/link";

import { ThemeToggle } from "@/components/layout/theme-toggle";

export default function AuthLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <main className="grid min-h-dvh place-items-center px-4 py-10">
      <div className="absolute top-4 right-4">
        <ThemeToggle />
      </div>
      <div className="w-full max-w-sm">
        <Link
          href="/"
          className="focus-visible:ring-completion-ring mx-auto mb-8 flex w-fit items-center gap-3 rounded-lg outline-none focus-visible:ring-2"
        >
          <span className="bg-medication-gym-complete grid size-9 place-items-center rounded-xl text-sm font-bold text-white">
            D
          </span>
          <span className="text-lg font-semibold">Discipline</span>
        </Link>
        {children}
      </div>
    </main>
  );
}
