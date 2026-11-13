"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import {
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Droplet,
  Dumbbell,
  Heart,
  Pill,
  Plus,
  RotateCcw,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { dateLocale, type Preferences } from "@/features/settings/preferences";
import type { TrackerField } from "@/features/trackers/validation";
import { updateEntry, updateSchedule } from "./actions";
import type { DayData } from "./data";
import { displayDateKey, shiftDateKey } from "./dates";

const inputClass =
  "bg-elevated focus-visible:ring-completion-ring mt-1 block min-h-11 w-full rounded-lg border px-3 py-2 text-sm outline-none focus-visible:ring-2";
const iconMap = {
  check: Check,
  pill: Pill,
  dumbbell: Dumbbell,
  book: BookOpen,
  droplet: Droplet,
  heart: Heart,
};
const colorClass = {
  blue: "bg-blue-100 text-blue-900 dark:bg-blue-950 dark:text-blue-200",
  green: "bg-green-100 text-green-900 dark:bg-green-950 dark:text-green-200",
  purple:
    "bg-purple-100 text-purple-900 dark:bg-purple-950 dark:text-purple-200",
  orange:
    "bg-orange-100 text-orange-900 dark:bg-orange-950 dark:text-orange-200",
  pink: "bg-pink-100 text-pink-900 dark:bg-pink-950 dark:text-pink-200",
  slate: "bg-slate-100 text-slate-900 dark:bg-slate-800 dark:text-slate-200",
};
const weekdayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function displayTime(value: string, format: Preferences["timeFormat"]) {
  if (format === "24") return value;
  const [hour, minute] = value.split(":").map(Number);
  return new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    timeZone: "UTC",
  }).format(new Date(Date.UTC(2000, 0, 1, hour, minute)));
}

function localDateTime(value: Date | string | null, fallback: string) {
  const date = value ? new Date(value) : new Date(fallback);
  if (Number.isNaN(date.getTime())) return "";
  const offset = date.getTimezoneOffset() * 60_000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 16);
}

function FieldInput({
  field,
  value,
  onChange,
}: {
  field: TrackerField;
  value: boolean | number | string | undefined;
  onChange: (value: boolean | number | string | undefined) => void;
}) {
  if (field.type === "checkbox")
    return (
      <label className="bg-elevated flex min-h-11 items-center gap-3 rounded-lg border px-3 text-sm">
        <input
          type="checkbox"
          checked={value === true}
          onChange={(event) => onChange(event.target.checked)}
        />
        {field.label}
      </label>
    );
  return (
    <label className="text-sm font-medium">
      {field.label}
      {field.type === "duration" ? " (minutes)" : ""}
      <input
        className={inputClass}
        type={field.type === "text" ? "text" : "number"}
        min={field.type === "duration" ? 0 : undefined}
        step={field.type === "text" ? undefined : "any"}
        maxLength={field.type === "text" ? 500 : undefined}
        value={typeof value === "boolean" || value === undefined ? "" : value}
        onChange={(event) =>
          onChange(
            event.target.value === ""
              ? undefined
              : field.type === "text"
                ? event.target.value
                : event.target.valueAsNumber,
          )
        }
      />
    </label>
  );
}

function EntryEditor({
  occurrence,
  pending,
  run,
}: {
  occurrence: DayData["occurrences"][number];
  pending: boolean;
  run: (value: unknown, notice: string) => void;
}) {
  const { entry, schedule, snapshot, dueDate, dueTime } = occurrence;
  const [status, setStatus] = useState<"completed" | "skipped">(
    entry?.status ?? "completed",
  );
  const [occurredAt, setOccurredAt] = useState(
    localDateTime(entry?.occurredAt ?? null, `${dueDate}T${dueTime}`),
  );
  const [notes, setNotes] = useState(entry?.notes ?? "");
  const [values, setValues] = useState<
    Record<string, boolean | number | string>
  >(entry?.values ?? {});
  const fields = snapshot.fields.filter((field) => !field.archived);
  function submit(event: FormEvent) {
    event.preventDefault();
    run(
      {
        op: "saveEntry",
        entryId: entry?.id,
        version: entry?.version ?? 0,
        scheduleId: schedule.id,
        dueDate,
        dueTime,
        status,
        occurredAt:
          status === "completed" && occurredAt
            ? new Date(occurredAt).toISOString()
            : null,
        notes,
        values,
      },
      entry ? "Entry updated." : "Entry saved.",
    );
  }
  return (
    <form onSubmit={submit} className="mt-4 border-t pt-4">
      <fieldset disabled={pending} className="space-y-4 disabled:opacity-60">
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="text-sm font-medium">
            Status
            <select
              className={inputClass}
              value={status}
              onChange={(event) =>
                setStatus(event.target.value as "completed" | "skipped")
              }
            >
              <option value="completed">Completed</option>
              <option value="skipped">Skipped</option>
            </select>
          </label>
          {status === "completed" && (
            <label className="text-sm font-medium">
              Actual time
              <input
                required
                type="datetime-local"
                className={inputClass}
                value={occurredAt}
                onChange={(event) => setOccurredAt(event.target.value)}
              />
            </label>
          )}
        </div>
        {fields.length > 0 && (
          <div className="grid gap-4 sm:grid-cols-2">
            {fields.map((field) => (
              <FieldInput
                key={field.id}
                field={field}
                value={values[field.id]}
                onChange={(value) =>
                  setValues((current) => {
                    const next = { ...current };
                    if (value === undefined) delete next[field.id];
                    else next[field.id] = value;
                    return next;
                  })
                }
              />
            ))}
          </div>
        )}
        <label className="block text-sm font-medium">
          Notes
          <textarea
            className={inputClass}
            rows={3}
            maxLength={1000}
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
          />
        </label>
      </fieldset>
      <div className="mt-4 flex flex-wrap gap-2">
        <Button type="submit" disabled={pending}>
          {entry ? "Update entry" : "Save entry"}
        </Button>
        {entry && (
          <Button
            variant="ghost"
            disabled={pending}
            onClick={() =>
              run(
                { op: "undoEntry", entryId: entry.id, version: entry.version },
                "Entry removed. You can log it again.",
              )
            }
          >
            <RotateCcw className="mr-2 size-4" aria-hidden="true" />
            Undo log
          </Button>
        )}
      </div>
    </form>
  );
}

function ScheduleEditor({
  tracker,
  schedule,
  today,
  timeFormat,
  pending,
  run,
}: {
  tracker: DayData["trackers"][number];
  schedule?: DayData["schedules"][number];
  today: string;
  timeFormat: Preferences["timeFormat"];
  pending: boolean;
  run: (value: unknown, notice: string) => void;
}) {
  const [editing, setEditing] = useState(!schedule);
  const [startDate, setStartDate] = useState(schedule?.startDate ?? today);
  const [endDate, setEndDate] = useState(schedule?.endDate ?? "");
  const [weekdays, setWeekdays] = useState<number[]>(
    schedule?.weekdays ?? [0, 1, 2, 3, 4, 5, 6],
  );
  const [times, setTimes] = useState<string[]>(schedule?.times ?? ["08:00"]);
  const openPause = schedule?.pauses.findLast((pause) => pause.end === null);
  function submit(event: FormEvent) {
    event.preventDefault();
    run(
      {
        op: "saveSchedule",
        trackerId: tracker.id,
        scheduleId: schedule?.id,
        version: schedule?.version ?? 0,
        effectiveDate: today,
        startDate,
        endDate: endDate || null,
        weekdays,
        times,
      },
      schedule ? "Schedule updated from today." : "Schedule created.",
    );
    setEditing(false);
  }
  if (!editing && schedule)
    return (
      <div className="bg-elevated rounded-xl border p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="font-medium">{tracker.name}</h3>
            <p className="text-secondary mt-1 text-sm">
              {schedule.weekdays.length === 7
                ? "Every day"
                : schedule.weekdays.map((day) => weekdayNames[day]).join(", ")}
              {" · "}
              {schedule.times
                .map((time) => displayTime(time, timeFormat))
                .join(", ")}
              {schedule.endDate ? ` · until ${schedule.endDate}` : ""}
            </p>
            {openPause && (
              <p className="text-skipped mt-1 text-sm">
                Paused since {openPause.start}
              </p>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="ghost"
              className="border"
              onClick={() => setEditing(true)}
            >
              Edit
            </Button>
            <Button
              variant="ghost"
              className="border"
              disabled={pending}
              onClick={() =>
                run(
                  {
                    op: openPause ? "resumeSchedule" : "pauseSchedule",
                    scheduleId: schedule.id,
                    version: schedule.version,
                    date: today,
                  },
                  openPause ? "Schedule resumed." : "Schedule paused.",
                )
              }
            >
              {openPause ? "Resume" : "Pause"}
            </Button>
          </div>
        </div>
      </div>
    );
  return (
    <form onSubmit={submit} className="bg-elevated rounded-xl border p-4">
      <fieldset disabled={pending} className="space-y-4 disabled:opacity-60">
        <div className="flex items-center justify-between gap-3">
          <h3 className="font-medium">{tracker.name}</h3>
          {schedule && (
            <Button variant="ghost" onClick={() => setEditing(false)}>
              Cancel
            </Button>
          )}
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="text-sm font-medium">
            Start date
            <input
              required
              type="date"
              className={inputClass}
              value={startDate}
              onChange={(event) => setStartDate(event.target.value)}
            />
          </label>
          <label className="text-sm font-medium">
            End date (optional)
            <input
              type="date"
              min={startDate}
              className={inputClass}
              value={endDate}
              onChange={(event) => setEndDate(event.target.value)}
            />
          </label>
        </div>
        <fieldset>
          <legend className="text-sm font-medium">Days</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {weekdayNames.map((name, day) => (
              <label
                key={name}
                className={`flex min-h-10 items-center gap-2 rounded-lg border px-3 text-sm ${weekdays.includes(day) ? "bg-card" : "text-secondary"}`}
              >
                <input
                  type="checkbox"
                  checked={weekdays.includes(day)}
                  onChange={(event) =>
                    setWeekdays(
                      event.target.checked
                        ? [...weekdays, day]
                        : weekdays.filter((item) => item !== day),
                    )
                  }
                />
                {name}
              </label>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend className="text-sm font-medium">Times</legend>
          <div className="mt-2 grid gap-2 sm:grid-cols-2">
            {times.map((time, index) => (
              <div key={index} className="flex gap-2">
                <input
                  required
                  type="time"
                  className={`${inputClass} mt-0`}
                  value={time}
                  onChange={(event) =>
                    setTimes(
                      times.map((item, itemIndex) =>
                        itemIndex === index ? event.target.value : item,
                      ),
                    )
                  }
                />
                {times.length > 1 && (
                  <Button
                    size="icon"
                    variant="ghost"
                    aria-label="Remove time"
                    onClick={() =>
                      setTimes(
                        times.filter((_, itemIndex) => itemIndex !== index),
                      )
                    }
                  >
                    <Trash2 className="size-4" aria-hidden="true" />
                  </Button>
                )}
              </div>
            ))}
          </div>
          <Button
            variant="ghost"
            className="mt-2 border"
            disabled={times.length >= 12}
            onClick={() => setTimes([...times, "12:00"])}
          >
            <Plus className="mr-2 size-4" aria-hidden="true" /> Add time
          </Button>
        </fieldset>
      </fieldset>
      <Button
        type="submit"
        className="mt-4"
        disabled={pending || weekdays.length === 0}
      >
        Save schedule
      </Button>
    </form>
  );
}

export function TodayDashboard({
  data,
  selectedDate,
  today,
  preferences,
}: {
  data: DayData;
  selectedDate: string;
  today: string;
  preferences: Preferences;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  function run(input: unknown, successNotice: string) {
    setError("");
    setNotice("");
    startTransition(async () => {
      try {
        const result = await (typeof input === "object" &&
        input &&
        "op" in input &&
        String(input.op).includes("Schedule")
          ? updateSchedule(input)
          : updateEntry(input));
        if (result.error) return setError(result.error);
        setNotice(successNotice);
        router.refresh();
      } catch {
        setError("Couldn’t reach the service. Please try again.");
      }
    });
  }
  const complete = data.occurrences.filter(
    (item) => item.entry?.status === "completed",
  ).length;
  return (
    <div className="space-y-8">
      <Card className="p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-lg font-semibold">
              {displayDateKey(selectedDate, dateLocale(preferences.dateFormat))}
            </p>
            <p className="text-secondary text-sm">
              {complete} of {data.occurrences.length} completed
            </p>
          </div>
          <nav aria-label="Choose day" className="flex items-center gap-1">
            <Link
              className="hover:bg-elevated focus-visible:ring-completion-ring inline-flex size-10 items-center justify-center rounded-lg focus-visible:ring-2"
              href={`/today?date=${shiftDateKey(selectedDate, -1)}`}
              aria-label="Previous day"
            >
              <ChevronLeft className="size-5" />
            </Link>
            {selectedDate !== today && (
              <Link
                className="hover:bg-elevated rounded-lg px-3 py-2 text-sm font-medium"
                href="/today"
              >
                Today
              </Link>
            )}
            <input
              type="date"
              value={selectedDate}
              onChange={(event) =>
                router.push(`/today?date=${event.target.value}`)
              }
              aria-label="Choose date"
              className="bg-elevated focus-visible:ring-completion-ring min-h-10 rounded-lg border px-2 text-sm outline-none focus-visible:ring-2"
            />
            <Link
              className="hover:bg-elevated focus-visible:ring-completion-ring inline-flex size-10 items-center justify-center rounded-lg focus-visible:ring-2"
              href={`/today?date=${shiftDateKey(selectedDate, 1)}`}
              aria-label="Next day"
            >
              <ChevronRight className="size-5" />
            </Link>
          </nav>
        </div>
      </Card>

      {(error || notice) && (
        <p
          role="status"
          className={`rounded-lg border px-4 py-3 text-sm ${error ? "border-missed text-missed" : "border-medication-complete text-medication-complete"}`}
        >
          {error || notice}
        </p>
      )}

      <section aria-labelledby="due-heading">
        <div className="mb-4 flex items-end justify-between gap-3">
          <div>
            <h2 id="due-heading" className="text-xl font-semibold">
              Scheduled items
            </h2>
            <p className="text-secondary mt-1 text-sm">
              Complete, skip, or open details to record values and notes.
            </p>
          </div>
        </div>
        {data.occurrences.length === 0 ? (
          <Card className="p-8 text-center">
            <p className="font-medium">Nothing scheduled for this day.</p>
            <p className="text-secondary mt-2 text-sm">
              Add or adjust a schedule below.
            </p>
          </Card>
        ) : (
          <div className="space-y-3">
            {data.occurrences.map((occurrence) => {
              const Icon = iconMap[occurrence.snapshot.trackerIcon];
              const status = occurrence.entry?.status;
              return (
                <Card
                  key={`${occurrence.schedule.seriesId}:${occurrence.dueTime}`}
                  className="p-4 sm:p-5"
                >
                  <div className="flex flex-wrap items-center gap-4">
                    <span
                      className={`flex size-11 shrink-0 items-center justify-center rounded-xl ${colorClass[occurrence.snapshot.trackerColor]}`}
                    >
                      <Icon className="size-5" aria-hidden="true" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <h3 className="truncate font-medium">
                        {occurrence.snapshot.trackerName}
                      </h3>
                      <p className="text-secondary text-sm">
                        {displayTime(
                          occurrence.dueTime,
                          preferences.timeFormat,
                        )}{" "}
                        ·{" "}
                        {status === "completed"
                          ? "Completed"
                          : status === "skipped"
                            ? "Skipped"
                            : selectedDate < today
                              ? "Not logged"
                              : "Pending"}
                      </p>
                    </div>
                    {!occurrence.entry && selectedDate <= today && (
                      <div className="flex gap-2">
                        <Button
                          disabled={pending}
                          onClick={() =>
                            run(
                              {
                                op: "saveEntry",
                                version: 0,
                                scheduleId: occurrence.schedule.id,
                                dueDate: selectedDate,
                                dueTime: occurrence.dueTime,
                                status: "completed",
                                occurredAt: null,
                                notes: "",
                                values: {},
                              },
                              "Marked complete.",
                            )
                          }
                        >
                          <Check className="mr-2 size-4" />
                          Complete
                        </Button>
                        <Button
                          variant="ghost"
                          className="border"
                          disabled={pending}
                          onClick={() =>
                            run(
                              {
                                op: "saveEntry",
                                version: 0,
                                scheduleId: occurrence.schedule.id,
                                dueDate: selectedDate,
                                dueTime: occurrence.dueTime,
                                status: "skipped",
                                occurredAt: null,
                                notes: "",
                                values: {},
                              },
                              "Marked skipped.",
                            )
                          }
                        >
                          Skip
                        </Button>
                      </div>
                    )}
                  </div>
                  {selectedDate <= today ? (
                    <details className="mt-3">
                      <summary className="text-secondary cursor-pointer text-sm font-medium">
                        {occurrence.entry ? "Edit details" : "Add details"}
                      </summary>
                      <EntryEditor
                        occurrence={occurrence}
                        pending={pending}
                        run={run}
                      />
                    </details>
                  ) : (
                    <p className="text-secondary mt-3 text-sm">
                      Future entries become available on their scheduled day.
                    </p>
                  )}
                </Card>
              );
            })}
          </div>
        )}
      </section>

      <section aria-labelledby="schedule-heading">
        <h2 id="schedule-heading" className="text-xl font-semibold">
          Schedules
        </h2>
        <p className="text-secondary mt-1 text-sm">
          Changes and pauses take effect today. Earlier schedule revisions stay
          attached to past entries.
        </p>
        <div className="mt-4 space-y-3">
          {data.trackers.length === 0 ? (
            <Card className="p-6 text-center">
              <p className="font-medium">Create a tracker first.</p>
              <Link
                href="/trackers"
                className="text-calendar-accent mt-2 inline-block text-sm font-medium"
              >
                Open tracker library
              </Link>
            </Card>
          ) : (
            data.trackers.map((tracker) => (
              <ScheduleEditor
                key={tracker.id}
                tracker={tracker}
                schedule={data.schedules.find(
                  (item) => item.trackerId === tracker.id,
                )}
                today={today}
                timeFormat={preferences.timeFormat}
                pending={pending}
                run={run}
              />
            ))
          )}
        </div>
      </section>
    </div>
  );
}
