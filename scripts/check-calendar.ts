// Run: node --import tsx scripts/check-calendar.ts
import assert from "node:assert/strict";
import {
  addDays,
  dateKey,
  moveDate,
  visibleDates,
} from "../src/features/calendar/dates";

const date = (value: string) => new Date(`${value}T12:00:00`);

assert.equal(dateKey(moveDate(date("2024-01-31"), 1, "month")), "2024-02-29");
assert.equal(dateKey(moveDate(date("2025-03-31"), -1, "month")), "2025-02-28");
assert.equal(dateKey(moveDate(date("2025-12-31"), 1, "day")), "2026-01-01");
assert.equal(dateKey(moveDate(date("2026-01-01"), -1, "week")), "2025-12-25");
const month = visibleDates(date("2026-08-15"), "month");
assert.equal(month.length, 42);
assert.equal(dateKey(month[0]), "2026-07-26");
assert.equal(dateKey(month[41]), "2026-09-05");
assert.equal(new Set(month.map((date) => dateKey(date))).size, 42);
assert.equal(visibleDates(date("2026-09-13"), "week")[0].getDay(), 0);
assert.deepEqual(
  visibleDates(date("2026-09-13"), "day").map((date) => dateKey(date)),
  ["2026-09-13"],
);
for (const timezone of [
  "Asia/Kathmandu",
  "America/New_York",
  "Europe/London",
]) {
  process.env.TZ = timezone;
  for (const day of ["2026-03-07", "2026-10-31"]) {
    const next = addDays(date(day), 1);
    assert.equal(next.getHours(), 12);
    assert.equal(
      dateKey(next),
      day === "2026-03-07" ? "2026-03-08" : "2026-11-01",
    );
  }
}
console.log(
  "Calendar checks passed: month ends, leap years, year boundaries, grid ranges, and DST.",
);

assert.equal(
  dateKey(new Date("2026-09-12T20:00:00Z"), "Asia/Kathmandu"),
  "2026-09-13",
);
assert.equal(
  dateKey(new Date("2026-09-13T02:00:00Z"), "America/New_York"),
  "2026-09-12",
);
assert.equal(visibleDates(date("2026-09-13"), "week", 1)[0].getDay(), 1);
assert.equal(visibleDates(date("2026-09-13"), "month", 6)[0].getDay(), 6);
