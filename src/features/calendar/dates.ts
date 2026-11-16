export type CalendarView = "month" | "week" | "day";

export function dateKey(date: Date, timeZone?: string) {
  if (timeZone) {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).formatToParts(date);
    return ["year", "month", "day"]
      .map((type) => parts.find((part) => part.type === type)!.value)
      .join("-");
  }
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export function addDays(date: Date, days: number) {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

export function moveDate(date: Date, amount: number, view: CalendarView) {
  if (view !== "month")
    return addDays(date, amount * (view === "week" ? 7 : 1));
  const next = new Date(date);
  next.setDate(1);
  next.setMonth(next.getMonth() + amount);
  const lastDay = new Date(
    next.getFullYear(),
    next.getMonth() + 1,
    0,
  ).getDate();
  next.setDate(Math.min(date.getDate(), lastDay));
  return next;
}

export function visibleDates(date: Date, view: CalendarView, weekStartsOn = 0) {
  const start = new Date(date);
  if (view === "month") start.setDate(1);
  if (view !== "day")
    start.setDate(start.getDate() - ((start.getDay() - weekStartsOn + 7) % 7));
  return Array.from(
    { length: view === "month" ? 42 : view === "week" ? 7 : 1 },
    (_, i) => addDays(start, i),
  );
}
