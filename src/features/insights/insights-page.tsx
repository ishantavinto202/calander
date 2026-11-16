"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { dateKey } from "@/features/calendar/dates";
import { getHistory } from "@/features/calendar-items/actions";
import { shiftDateKey } from "@/features/schedules/dates";
import type { Preferences } from "@/features/settings/preferences";
import { cn } from "@/lib/utils";
import {
  resolveCategory,
  type CustomCategory,
  type HistoryItem,
} from "@/types/calendar";
import { ActivityChart } from "./activity-chart";
import {
  activityBuckets,
  applyFilter,
  filterOptions,
  heatmapDays,
  HISTORY_DAYS,
  rangeFor,
  summarise,
  timeframes,
  type Filter,
  type TimeframeId,
} from "./compute";
import { Heatmap } from "./heatmap";

const pill =
  "focus-visible:ring-completion-ring inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-sm outline-none focus-visible:ring-2";

function isSame(a: Filter, b: Filter) {
  if (a.type !== b.type) return false;
  if (a.type === "category" && b.type === "category")
    return a.category === b.category;
  if (a.type === "title" && b.type === "title")
    return a.title.toLowerCase() === b.title.toLowerCase();
  return true;
}

export function InsightsPage({ preferences }: { preferences: Preferences }) {
  const [timeframe, setTimeframe] = useState<TimeframeId>("monthly");
  const [filter, setFilter] = useState<Filter>({ type: "all" });
  const [items, setItems] = useState<HistoryItem[] | null>(null);
  const [customs, setCustoms] = useState<CustomCategory[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      const today = dateKey(new Date(), preferences.timezone);
      const result = await getHistory({
        from: shiftDateKey(today, -(HISTORY_DAYS - 1)),
        to: today,
      });
      if (cancelled) return;
      if ("error" in result) setError(result.error);
      else {
        setError(null);
        setItems(result.items);
        setCustoms(result.categories);
      }
    }
    void load();
    // Ticking items on the calendar in another tab shows up when you return.
    window.addEventListener("focus", load);
    return () => {
      cancelled = true;
      window.removeEventListener("focus", load);
    };
  }, [preferences.timezone]);

  const today = dateKey(new Date(), preferences.timezone);
  const view = useMemo(() => {
    if (!items) return null;
    const { days } = rangeFor(today, timeframe);
    const filtered = applyFilter(items, filter);
    const inRange = filtered.filter(
      (item) => item.date >= days[0] && item.date <= today,
    );
    const completed = inRange.filter((item) => item.isCompleted);
    return {
      options: filterOptions(items),
      summary: summarise(days, today, inRange, filtered),
      rows: activityBuckets(
        days,
        completed,
        timeframe,
        preferences.weekStartsOn,
      ),
      heat: heatmapDays(days, completed),
    };
  }, [items, filter, timeframe, today, preferences.weekStartsOn]);

  const resolve = (key: string) => resolveCategory(key, customs);
  const heatColor =
    filter.type === "category"
      ? resolve(filter.category).cssVar
      : filter.type === "title"
        ? resolve(
            items?.find(
              (item) =>
                item.title.trim().toLowerCase() === filter.title.toLowerCase(),
            )?.category ?? "task",
          ).cssVar
        : "var(--calendar-accent)";

  const activeTimeframe = timeframes.find((entry) => entry.id === timeframe)!;

  return (
    <section aria-label="Insights" className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            Insights
          </h1>
          <p className="text-secondary mt-1 text-sm">
            {activeTimeframe.hint} · how consistently you check things off.
          </p>
        </div>
        <div
          role="group"
          aria-label="Timeframe"
          className="bg-elevated flex flex-wrap gap-1 rounded-xl p-1"
        >
          {timeframes.map((entry) => (
            <button
              key={entry.id}
              type="button"
              aria-pressed={timeframe === entry.id}
              onClick={() => setTimeframe(entry.id)}
              className={cn(
                "focus-visible:ring-completion-ring rounded-lg px-3 py-1.5 text-sm font-medium outline-none focus-visible:ring-2",
                timeframe === entry.id
                  ? "bg-card text-foreground shadow-sm"
                  : "text-secondary hover:text-foreground",
              )}
            >
              {entry.label}
            </button>
          ))}
        </div>
      </header>

      {error && (
        <p role="alert" className="text-missed text-sm">
          {error}
        </p>
      )}
      {!items && !error && (
        <p role="status" className="text-secondary text-sm">
          Loading insights…
        </p>
      )}

      {items && view && items.length === 0 && (
        <div className="bg-card rounded-2xl border p-8 text-center">
          <p className="font-medium">Nothing to show yet</p>
          <p className="text-secondary mt-1 text-sm">
            Add and tick off items on the{" "}
            <Link href="/calendar" className="underline">
              calendar
            </Link>{" "}
            and your patterns will appear here.
          </p>
        </div>
      )}

      {items && view && items.length > 0 && (
        <>
          <div
            role="group"
            aria-label="Filter by category or item"
            className="flex flex-wrap gap-2"
          >
            <button
              type="button"
              aria-pressed={filter.type === "all"}
              onClick={() => setFilter({ type: "all" })}
              className={cn(
                pill,
                filter.type === "all"
                  ? "bg-foreground text-background border-transparent"
                  : "bg-card hover:bg-elevated",
              )}
            >
              All Categories
            </button>
            {view.options.categories.map((category) => {
              const next: Filter = { type: "category", category };
              return (
                <button
                  key={category}
                  type="button"
                  aria-pressed={isSame(filter, next)}
                  onClick={() => setFilter(next)}
                  className={cn(
                    pill,
                    resolve(category).chip,
                    isSame(filter, next) && "ring-foreground ring-2",
                  )}
                >
                  <span
                    aria-hidden="true"
                    className={cn(
                      "size-2 rounded-full",
                      resolve(category).swatch,
                    )}
                  />
                  {resolve(category).label}
                </button>
              );
            })}
            {view.options.titles.map(({ title, category }) => {
              const next: Filter = { type: "title", title };
              return (
                <button
                  key={title.toLowerCase()}
                  type="button"
                  aria-pressed={isSame(filter, next)}
                  onClick={() => setFilter(next)}
                  className={cn(
                    pill,
                    "bg-card hover:bg-elevated",
                    isSame(filter, next) && "ring-foreground ring-2",
                  )}
                >
                  <span
                    aria-hidden="true"
                    className={cn(
                      "size-2 rounded-full",
                      resolve(category).swatch,
                    )}
                  />
                  {title}
                </button>
              );
            })}
          </div>

          <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Metric
              label="Total completions"
              value={`${view.summary.completedDays} / ${view.summary.totalDays}`}
              note={`days · ${view.summary.itemsCompleted} items checked`}
            />
            <Metric
              label="Completion rate"
              value={`${view.summary.rate}%`}
              note={`of ${view.summary.itemsPlanned} planned items`}
            />
            <Metric
              label="Current streak"
              value={`${view.summary.streak}`}
              note={view.summary.streak === 1 ? "day" : "days in a row"}
            />
            <Metric
              label="Top category"
              value={
                view.summary.topCategory
                  ? resolve(view.summary.topCategory.category).label
                  : "—"
              }
              note={
                view.summary.topCategory
                  ? `${view.summary.topCategory.count} completed`
                  : "nothing completed yet"
              }
            />
          </dl>

          <div className="bg-card space-y-3 rounded-2xl border p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-medium">Activity</h2>
              <ul
                className="text-secondary flex flex-wrap gap-3 text-xs"
                aria-label="Legend"
              >
                {view.options.categories.map((category) => (
                  <li key={category} className="flex items-center gap-1.5">
                    <span
                      aria-hidden="true"
                      className={cn(
                        "size-2.5 rounded-sm",
                        resolve(category).swatch,
                      )}
                    />
                    {resolve(category).label}
                  </li>
                ))}
              </ul>
            </div>
            <ActivityChart
              rows={view.rows}
              categories={view.options.categories.map(resolve)}
            />
          </div>

          <div className="bg-card space-y-3 rounded-2xl border p-4 sm:p-5">
            <h2 className="font-medium">Consistency</h2>
            <Heatmap
              days={view.heat}
              color={heatColor}
              weekStartsOn={preferences.weekStartsOn}
            />
          </div>
        </>
      )}
    </section>
  );
}

function Metric({
  label,
  value,
  note,
}: {
  label: string;
  value: string;
  note: string;
}) {
  return (
    <div className="bg-card rounded-2xl border p-4">
      <dt className="text-secondary text-xs">{label}</dt>
      <dd className="mt-1 text-2xl font-semibold tracking-tight">{value}</dd>
      <dd className="text-muted mt-0.5 text-xs">{note}</dd>
    </div>
  );
}
