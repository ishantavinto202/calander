"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  type TooltipContentProps,
} from "recharts";
import type { CategoryDisplay } from "@/types/calendar";
import { shortDate, type ChartRow } from "./compute";

function ChartTooltip({ active, payload }: TooltipContentProps) {
  const row = payload?.[0]?.payload as ChartRow | undefined;
  if (!active || !row) return null;
  const shown = row.details.slice(0, 8);
  return (
    <div className="bg-card max-w-64 rounded-lg border p-3 text-xs shadow-lg">
      <p className="font-medium">
        {row.total} completed · {row.label}
      </p>
      {shown.length > 0 && (
        <ul className="text-secondary mt-1.5 space-y-0.5">
          {shown.map((detail, index) => (
            <li key={index}>
              {shortDate(detail.date)} — {detail.title}
            </li>
          ))}
          {row.details.length > shown.length && (
            <li>+{row.details.length - shown.length} more</li>
          )}
        </ul>
      )}
    </div>
  );
}

export function ActivityChart({
  rows,
  categories,
}: {
  rows: ChartRow[];
  categories: CategoryDisplay[];
}) {
  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={rows}
          margin={{ top: 8, right: 8, bottom: 0, left: -16 }}
        >
          <CartesianGrid
            vertical={false}
            stroke="var(--border)"
            strokeDasharray="3 3"
          />
          <XAxis
            dataKey="label"
            tickLine={false}
            axisLine={{ stroke: "var(--border)" }}
            tick={{ fill: "var(--secondary)", fontSize: 11 }}
            interval="preserveStartEnd"
            minTickGap={12}
          />
          <YAxis
            allowDecimals={false}
            tickLine={false}
            axisLine={false}
            tick={{ fill: "var(--secondary)", fontSize: 11 }}
          />
          <Tooltip
            content={ChartTooltip}
            cursor={{ fill: "var(--elevated)", opacity: 0.6 }}
          />
          {categories.map((category) => (
            <Bar
              key={category.key}
              dataKey={(row: ChartRow) => row.counts[category.key] ?? 0}
              name={category.label}
              stackId="completed"
              fill={category.cssVar}
              maxBarSize={40}
              isAnimationActive={false}
            />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
