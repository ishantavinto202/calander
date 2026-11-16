import { shiftDateKey } from "@/features/schedules/dates";
import type { HistoryItem } from "@/types/calendar";

export const timeframes = [
  { id: "weekly", label: "Weekly", hint: "Last 7 days" },
  { id: "monthly", label: "Monthly", hint: "This month so far" },
  { id: "quarterly", label: "Quarterly", hint: "Last 3 months" },
  { id: "half", label: "6 Months", hint: "Last 6 months" },
  { id: "yearly", label: "Yearly", hint: "Last 12 months" },
] as const;
export type TimeframeId = (typeof timeframes)[number]["id"];

/** How far back to fetch: enough for a yearly view and long streaks. */
export const HISTORY_DAYS = 365;

export type Filter =
  | { type: "all" }
  | { type: "category"; category: string }
  | { type: "title"; title: string };

const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];
const weekdayOf = (key: string) => new Date(`${key}T12:00:00Z`).getUTCDay();
const dayOfMonth = (key: string) => Number(key.slice(8, 10));
const monthLabel = (key: string) => MONTHS[Number(key.slice(5, 7)) - 1];
const shortDate = (key: string) => `${monthLabel(key)} ${dayOfMonth(key)}`;

export function rangeFor(today: string, timeframe: TimeframeId) {
  let from: string;
  switch (timeframe) {
    case "weekly":
      from = shiftDateKey(today, -6);
      break;
    case "monthly":
      from = `${today.slice(0, 8)}01`;
      break;
    case "quarterly":
      from = shiftDateKey(today, -90);
      break;
    case "half":
      from = shiftDateKey(today, -181);
      break;
    default:
      from = shiftDateKey(today, -364);
  }
  const days: string[] = [];
  for (let key = from; key <= today; key = shiftDateKey(key, 1)) days.push(key);
  return { from, to: today, days };
}

export function applyFilter(items: HistoryItem[], filter: Filter) {
  if (filter.type === "category")
    return items.filter((item) => item.category === filter.category);
  if (filter.type === "title") {
    const wanted = filter.title.toLowerCase();
    return items.filter((item) => item.title.trim().toLowerCase() === wanted);
  }
  return items;
}

/** Pills for the filter bar: categories that exist, then each distinct title. */
export function filterOptions(items: HistoryItem[]) {
  const categories = [...new Set(items.map((item) => item.category))];
  const titles = new Map<string, { title: string; category: string }>();
  for (const item of items) {
    const key = item.title.trim().toLowerCase();
    if (!titles.has(key))
      titles.set(key, { title: item.title.trim(), category: item.category });
  }
  return {
    categories,
    titles: [...titles.values()].sort((a, b) => a.title.localeCompare(b.title)),
  };
}

type Bucket = "day" | "week" | "month";

export function bucketFor(timeframe: TimeframeId): Bucket {
  if (timeframe === "weekly" || timeframe === "monthly") return "day";
  return timeframe === "yearly" ? "month" : "week";
}

export type ChartRow = {
  key: string;
  label: string;
  total: number;
  details: { date: string; title: string }[];
  /** Completed count per category key. */
  counts: Record<string, number>;
};

export function activityBuckets(
  days: string[],
  completed: HistoryItem[],
  timeframe: TimeframeId,
  weekStartsOn: number,
): ChartRow[] {
  const bucket = bucketFor(timeframe);
  const keyOf = (date: string) => {
    if (bucket === "day") return date;
    if (bucket === "month") return date.slice(0, 7);
    return shiftDateKey(date, -((weekdayOf(date) - weekStartsOn + 7) % 7));
  };
  const labelOf = (key: string) => {
    if (bucket === "month") return monthLabel(`${key}-01`);
    if (bucket === "week") return shortDate(key);
    return timeframe === "weekly"
      ? `${["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"][weekdayOf(key)]} ${dayOfMonth(key)}`
      : String(dayOfMonth(key));
  };
  const rows = new Map<string, ChartRow>();
  for (const day of days) {
    const key = keyOf(day);
    if (!rows.has(key))
      rows.set(key, {
        key,
        label: labelOf(key),
        total: 0,
        details: [],
        counts: {},
      });
  }
  for (const item of completed) {
    const row = rows.get(keyOf(item.date));
    if (!row) continue;
    row.counts[item.category] = (row.counts[item.category] ?? 0) + 1;
    row.total += 1;
    row.details.push({ date: item.date, title: item.title });
  }
  return [...rows.values()];
}

export function summarise(
  days: string[],
  today: string,
  inRange: HistoryItem[],
  allFiltered: HistoryItem[],
) {
  const completed = inRange.filter((item) => item.isCompleted);
  const completedDays = new Set(completed.map((item) => item.date));
  const counts = new Map<string, number>();
  for (const item of completed)
    counts.set(item.category, (counts.get(item.category) ?? 0) + 1);
  const top = [...counts.entries()].sort((a, b) => b[1] - a[1])[0];

  const everyCompletedDay = new Set(
    allFiltered.filter((item) => item.isCompleted).map((item) => item.date),
  );
  let streak = 0;
  // A streak is still alive if today hasn't been ticked off yet.
  let cursor = everyCompletedDay.has(today) ? today : shiftDateKey(today, -1);
  while (everyCompletedDay.has(cursor)) {
    streak += 1;
    cursor = shiftDateKey(cursor, -1);
  }

  return {
    completedDays: completedDays.size,
    totalDays: days.length,
    itemsCompleted: completed.length,
    itemsPlanned: inRange.length,
    rate: inRange.length
      ? Math.round((completed.length / inRange.length) * 100)
      : 0,
    streak,
    topCategory: top ? { category: top[0], count: top[1] } : null,
  };
}

export type HeatDay = { date: string; titles: string[] };

export function heatmapDays(days: string[], completed: HistoryItem[]) {
  const byDate = new Map<string, string[]>();
  for (const item of completed)
    byDate.set(item.date, [...(byDate.get(item.date) ?? []), item.title]);
  return days.map((date): HeatDay => ({
    date,
    titles: byDate.get(date) ?? [],
  }));
}

export { shortDate, weekdayOf };
