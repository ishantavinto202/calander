import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { ThemeToggle } from "@/components/layout/theme-toggle";
import { Card } from "@/components/ui/card";

export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-6xl flex-col px-4 py-6 sm:px-6 lg:px-10">
      <header className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="bg-medication-gym-complete grid size-9 place-items-center rounded-xl text-sm font-bold text-white">
            D
          </span>
          <span className="font-semibold">Discipline</span>
        </div>
        <ThemeToggle />
      </header>
      <section className="grid flex-1 items-center gap-10 py-16 lg:grid-cols-[1.15fr_0.85fr]">
        <div>
          <p className="text-medication-complete mb-4 text-sm font-medium">
            Show up for yourself.
          </p>
          <h1 className="max-w-2xl text-4xl font-semibold tracking-tight sm:text-6xl">
            Keep the habits that keep you well.
          </h1>
          <p className="text-secondary mt-6 max-w-xl text-lg leading-8">
            One calm place for medication, movement, money, and the daily
            choices that add up.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href="/today"
              className="bg-foreground text-background focus-visible:ring-completion-ring inline-flex h-11 items-center gap-2 rounded-lg px-5 text-sm font-medium transition-opacity outline-none hover:opacity-90 focus-visible:ring-2"
            >
              Open dashboard{" "}
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
            <Link
              href="/login"
              className="bg-card hover:bg-elevated focus-visible:ring-completion-ring inline-flex h-11 items-center rounded-lg border px-5 text-sm font-medium outline-none focus-visible:ring-2"
            >
              Log in
            </Link>
          </div>
        </div>
        <Card className="p-5 shadow-2xl shadow-black/10 sm:p-7">
          <p className="text-sm font-medium">Today</p>
          <p className="text-muted mt-1 text-sm">Static foundation preview</p>
          <div className="mt-7 space-y-3">
            {["Morning medication", "Gym session", "Log expenses"].map(
              (item, index) => (
                <div
                  key={item}
                  className="bg-elevated flex items-center gap-3 rounded-xl p-4"
                >
                  <span
                    className={`size-3 rounded-full ${index === 0 ? "bg-medication-complete" : index === 1 ? "bg-partial" : "bg-pending"}`}
                  />
                  <span className="text-sm">{item}</span>
                </div>
              ),
            )}
          </div>
        </Card>
      </section>
    </main>
  );
}
