"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import { shortDate, weekdayOf, type HeatDay } from "./compute";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function level(count: number) {
  return count === 0 ? 0 : count === 1 ? 1 : 2;
}

export function Heatmap({
  days,
  color,
  weekStartsOn,
}: {
  days: HeatDay[];
  /** CSS colour (a token reference) for the "done" shades. */
  color: string;
  weekStartsOn: number;
}) {
  const [hover, setHover] = useState<HeatDay | null>(null);
  const lead = days.length
    ? (weekdayOf(days[0].date) - weekStartsOn + 7) % 7
    : 0;
  const cells: (HeatDay | null)[] = [...Array(lead).fill(null), ...days];
  const background = (count: number) =>
    level(count) === 0
      ? "var(--elevated)"
      : level(count) === 1
        ? `color-mix(in srgb, ${color} 40%, var(--card))`
        : color;

  return (
    <div className="space-y-3">
      <div className="flex gap-2">
        <div
          aria-hidden="true"
          className="text-muted grid shrink-0 grid-rows-7 gap-1 text-[10px] leading-none"
        >
          {Array.from({ length: 7 }, (_, row) => (
            <span key={row} className="flex h-3.5 items-center">
              {row % 2 === 1 ? WEEKDAYS[(row + weekStartsOn) % 7] : ""}
            </span>
          ))}
        </div>
        <div className="scrollbar-thin overflow-x-auto pb-2">
          <div className="grid grid-flow-col grid-rows-7 gap-1">
            {cells.map((cell, index) =>
              cell ? (
                <span
                  key={cell.date}
                  role="img"
                  aria-label={`${shortDate(cell.date)}: ${
                    cell.titles.length
                      ? `${cell.titles.length} completed — ${cell.titles.join(", ")}`
                      : "nothing completed"
                  }`}
                  title={`${shortDate(cell.date)}: ${cell.titles.length} completed`}
                  onMouseEnter={() => setHover(cell)}
                  onMouseLeave={() => setHover(null)}
                  className={cn(
                    "size-3.5 rounded-[3px]",
                    cell.titles.length === 0 && "border",
                  )}
                  style={{ background: background(cell.titles.length) }}
                />
              ) : (
                <span key={`pad-${index}`} className="size-3.5" aria-hidden />
              ),
            )}
          </div>
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <p className="text-secondary min-h-4" aria-live="polite">
          {hover
            ? `${shortDate(hover.date)}: ${
                hover.titles.length
                  ? hover.titles.join(", ")
                  : "nothing completed"
              }`
            : "Hover a day to see what you completed."}
        </p>
        <div
          className="text-muted flex items-center gap-1.5"
          aria-hidden="true"
        >
          Less
          {[0, 1, 2].map((count) => (
            <span
              key={count}
              className={cn("size-3.5 rounded-[3px]", count === 0 && "border")}
              style={{ background: background(count) }}
            />
          ))}
          More
        </div>
      </div>
    </div>
  );
}
