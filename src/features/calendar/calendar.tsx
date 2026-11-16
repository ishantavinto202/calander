"use client";

import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type KeyboardEvent,
} from "react";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { DayCell } from "@/features/calendar-items/day-cell";
import { resolveCategory } from "@/types/calendar";
import { DayDrawer } from "@/features/calendar-items/day-drawer";
import { useDayItems } from "@/features/calendar-items/use-day-items";
import { dateLocale, type Preferences } from "@/features/settings/preferences";
import {
  addDays,
  dateKey,
  moveDate,
  visibleDates,
  type CalendarView,
} from "./dates";

const weekdays = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];
const fullDate = (date: Date) =>
  date.toLocaleDateString("en-US", { dateStyle: "full" });

function subscribeToDayChange(update: () => void) {
  const timer = setInterval(update, 60_000);
  window.addEventListener("focus", update);
  return () => {
    clearInterval(timer);
    window.removeEventListener("focus", update);
  };
}

export function Calendar({ preferences }: { preferences: Preferences }) {
  const todayKey = useSyncExternalStore(
    subscribeToDayChange,
    () => dateKey(new Date(), preferences.timezone),
    () => "",
  );
  const [selection, setSelection] = useState<Date | null>(null);
  const [view, setView] = useState<CalendarView>("month");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const calendarRef = useRef<HTMLDivElement>(null);
  const focusDate = useRef(false);
  const selectedKey = selection ? dateKey(selection) : todayKey;
  const rangeBase =
    selection ?? (todayKey ? new Date(`${todayKey}T12:00:00`) : null);
  const range = rangeBase
    ? visibleDates(rangeBase, view, preferences.weekStartsOn)
    : [];
  const dayItems = useDayItems(
    range.length ? dateKey(range[0]) : "",
    range.length ? dateKey(range[range.length - 1]) : "",
  );

  useEffect(() => {
    if (focusDate.current) {
      calendarRef.current
        ?.querySelector<HTMLButtonElement>(`[data-date="${selectedKey}"]`)
        ?.focus();
      focusDate.current = false;
    }
  }, [selectedKey, view]);

  // Escape / ✕ return focus to the date; an outside click leaves focus
  // wherever the user clicked.
  const closeDrawer = (restoreFocus: boolean) => {
    setDrawerOpen(false);
    if (restoreFocus) focusDate.current = true;
  };

  if (!todayKey)
    return (
      <p role="status" className="text-secondary p-6">
        Loading calendar…
      </p>
    );

  const today = new Date(`${todayKey}T12:00:00`);
  const selected = selection ?? today;
  const allDates = visibleDates(selected, view, preferences.weekStartsOn);
  const dates =
    view === "month" && allDates[35].getMonth() !== selected.getMonth()
      ? allDates.slice(0, 35)
      : allDates;
  const monthRows = dates.length / 7;
  const monthTitle = selected.toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });
  const title =
    view === "day"
      ? selected.toLocaleDateString("en-US", {
          month: "long",
          day: "numeric",
          year: "numeric",
        })
      : view === "week"
        ? `${dates[0].toLocaleDateString("en-US", { month: "short", day: "numeric", ...(dates[0].getFullYear() !== dates[6].getFullYear() ? { year: "numeric" } : {}) })} – ${dates[6].toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}`
        : monthTitle;

  function handleDateKey(event: KeyboardEvent<HTMLButtonElement>, date: Date) {
    let next: Date;
    switch (event.key) {
      case "ArrowLeft":
        next = addDays(date, -1);
        break;
      case "ArrowRight":
        next = addDays(date, 1);
        break;
      case "ArrowUp":
        next = addDays(date, -7);
        break;
      case "ArrowDown":
        next = addDays(date, 7);
        break;
      case "Home":
        next = addDays(
          date,
          -(date.getDay() - preferences.weekStartsOn + 7) % 7,
        );
        break;
      case "End":
        next = addDays(
          date,
          6 - ((date.getDay() - preferences.weekStartsOn + 7) % 7),
        );
        break;
      case "PageUp":
        next = moveDate(date, -1, view);
        break;
      case "PageDown":
        next = moveDate(date, 1, view);
        break;
      default:
        return;
    }
    event.preventDefault();
    focusDate.current = true;
    setSelection(next);
  }

  function dateButton(date: Date, monthCell = false) {
    const key = dateKey(date);
    const isToday = key === todayKey;
    const isSelected = key === selectedKey;
    return (
      <button
        type="button"
        data-date={key}
        tabIndex={isSelected ? 0 : -1}
        aria-label={`${fullDate(date)}${isToday ? ", today" : ""}`}
        aria-current={isToday ? "date" : undefined}
        aria-pressed={isSelected}
        onClick={() => {
          setSelection(date);
          if (monthCell) setDrawerOpen(true);
        }}
        onDoubleClick={() => {
          setSelection(date);
          setView("day");
        }}
        onKeyDown={(event) => handleDateKey(event, date)}
        className={cn(
          "focus-visible:ring-completion-ring text-sm outline-none focus-visible:ring-2",
          monthCell
            ? "group/date flex items-center gap-1 rounded-full"
            : "hover:bg-elevated flex w-full flex-col items-center gap-1 p-1 focus-visible:ring-inset sm:p-2",
          !monthCell && isSelected && "bg-elevated",
          date.getMonth() !== selected.getMonth() &&
            view === "month" &&
            "text-muted",
        )}
      >
        {!monthCell && (
          <span className="text-secondary text-xs tracking-wider uppercase">
            {weekdays[date.getDay()].slice(0, 3)}
          </span>
        )}
        <span
          className={cn(
            "grid size-6 place-items-center rounded-full text-xs",
            !monthCell && "size-10 text-xl",
            isToday &&
              "bg-calendar-accent text-calendar-on-accent font-semibold",
            isSelected && !isToday && "ring-calendar-accent ring-1",
            monthCell &&
              !isToday &&
              "group-hover/date:bg-elevated transition-colors",
          )}
        >
          {date.getDate()}
        </span>
        {monthCell && date.getDate() === 1 && (
          <span className="text-muted text-[10px] sm:text-xs">
            {date.toLocaleDateString("en-US", { month: "short" })}
          </span>
        )}
      </button>
    );
  }

  const dayListFor = (key: string) =>
    dayItems.items
      .filter((item) => item.date === key)
      .sort((a, b) => a.position - b.position);

  const openDay = (date: Date) => {
    setSelection(date);
    setDrawerOpen(true);
  };

  /** Full-width day section used by the phone layouts. */
  function agendaDay(date: Date) {
    const key = dateKey(date);
    const list = dayListFor(key);
    const done = list.filter((item) => item.isCompleted).length;
    const isToday = key === todayKey;
    return (
      <DayCell
        key={`agenda-${key}`}
        date={key}
        header={
          <div className="flex min-w-0 items-baseline gap-2 py-1">
            <span className="text-secondary text-xs font-medium tracking-wider uppercase">
              {weekdays[date.getDay()].slice(0, 3)}
            </span>
            <span
              className={cn(
                "text-lg font-semibold",
                isToday && "text-calendar-accent",
              )}
            >
              {date.getDate()}
            </span>
            {isToday && (
              <span className="text-calendar-accent text-xs font-medium">
                Today
              </span>
            )}
            <span className="text-muted truncate text-xs">
              {list.length ? `${done}/${list.length} done` : "Nothing planned"}
            </span>
          </div>
        }
        onOpen={() => openDay(date)}
        items={list}
        api={dayItems}
        className={cn("px-1.5 pb-2", isToday && "bg-calendar-accent/5")}
      />
    );
  }

  return (
    <section aria-label="Calendar" className="space-y-5">
      {/* Phones skip the decorative header; keep a heading for screen readers. */}
      <h1 className="sr-only sm:hidden">Calendar</h1>
      <header className="hidden items-center justify-between gap-3 sm:flex">
        <div className="flex items-center gap-3">
          <span className="bg-elevated text-calendar-accent grid size-11 place-items-center rounded-xl">
            <CalendarDays className="size-6" aria-hidden="true" />
          </span>
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">Calendar</h1>
            <p className="text-secondary text-sm">
              Make room for what matters.
            </p>
          </div>
        </div>
      </header>

      <div className="flex flex-wrap items-center gap-3">
        <Button
          variant="ghost"
          className="bg-card border"
          onClick={() => setSelection(null)}
        >
          Today
        </Button>
        <div className="flex items-center">
          <Button
            variant="ghost"
            size="icon"
            aria-label={`Previous ${view}`}
            onClick={() => setSelection(moveDate(selected, -1, view))}
          >
            <ChevronLeft className="size-5" aria-hidden="true" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            aria-label={`Next ${view}`}
            onClick={() => setSelection(moveDate(selected, 1, view))}
          >
            <ChevronRight className="size-5" aria-hidden="true" />
          </Button>
        </div>
        <h2
          aria-live="polite"
          aria-atomic="true"
          className="order-first w-full text-lg font-medium sm:order-none sm:w-auto sm:text-xl"
        >
          {title}
        </h2>
        <label className="ml-auto">
          <span className="sr-only">Calendar view</span>
          <select
            value={view}
            onChange={(event) => setView(event.target.value as CalendarView)}
            className="bg-card focus-visible:ring-completion-ring h-10 rounded-lg border px-3 text-sm outline-none focus-visible:ring-2"
          >
            <option value="month">Month</option>
            <option value="week">Week</option>
            <option value="day">Day</option>
          </select>
        </label>
      </div>

      <div
        ref={calendarRef}
        className="bg-card overflow-hidden rounded-2xl border shadow-sm"
      >
        {view === "month" ? (
          <>
            <div className="sm:hidden">
              <div className="grid grid-cols-7 border-b" aria-hidden="true">
                {Array.from(
                  { length: 7 },
                  (_, i) => weekdays[(i + preferences.weekStartsOn) % 7],
                ).map((day) => (
                  <span
                    key={day}
                    className="text-secondary py-2 text-center text-[11px] font-medium uppercase"
                  >
                    {day.slice(0, 1)}
                  </span>
                ))}
              </div>
              <div
                role="group"
                aria-label={monthTitle}
                className="grid grid-cols-7"
              >
                {dates.map((date) => {
                  const key = dateKey(date);
                  const list = dayListFor(key);
                  const isToday = key === todayKey;
                  const isSelected = key === selectedKey;
                  return (
                    <button
                      key={key}
                      type="button"
                      aria-label={`${fullDate(date)}${isToday ? ", today" : ""}, ${list.length} ${list.length === 1 ? "item" : "items"}`}
                      aria-pressed={isSelected}
                      onClick={() => setSelection(date)}
                      className="focus-visible:ring-completion-ring flex h-14 flex-col items-center gap-1 pt-1.5 outline-none focus-visible:ring-2 focus-visible:ring-inset"
                    >
                      <span
                        className={cn(
                          "grid size-7 place-items-center rounded-full text-sm",
                          date.getMonth() !== selected.getMonth() &&
                            "text-muted",
                          isToday &&
                            "bg-calendar-accent text-calendar-on-accent font-semibold",
                          isSelected && !isToday && "bg-elevated font-semibold",
                        )}
                      >
                        {date.getDate()}
                      </span>
                      <span
                        aria-hidden="true"
                        className="flex items-center gap-0.5"
                      >
                        {list.slice(0, 3).map((item) => (
                          <span
                            key={item.id}
                            className={cn(
                              "size-1.5 rounded-full",
                              resolveCategory(
                                item.category,
                                dayItems.categories,
                              ).swatch,
                              item.isCompleted && "opacity-40",
                            )}
                          />
                        ))}
                        {list.length > 3 && (
                          <span className="text-muted text-[9px] leading-none">
                            +
                          </span>
                        )}
                      </span>
                    </button>
                  );
                })}
              </div>
              <div className="border-t">{agendaDay(selected)}</div>
            </div>
            <div
              role="group"
              aria-label={monthTitle}
              aria-describedby="calendar-keyboard-help"
              className="hidden sm:block"
            >
              <div className="grid grid-cols-7 border-b">
                {Array.from(
                  { length: 7 },
                  (_, i) => weekdays[(i + preferences.weekStartsOn) % 7],
                ).map((day) => (
                  <div
                    key={day}
                    className="text-secondary py-3 text-center text-[11px] font-medium tracking-wider uppercase"
                  >
                    <abbr title={day} className="no-underline">
                      {day.slice(0, 3)}
                    </abbr>
                  </div>
                ))}
              </div>
              <div
                className="grid grid-cols-7"
                style={{
                  height: `max(${monthRows * 8}rem, calc(100dvh - 15rem))`,
                  gridTemplateRows: `repeat(${monthRows}, minmax(0, 1fr))`,
                }}
              >
                {dates.map((date) => {
                  const key = dateKey(date);
                  return (
                    <DayCell
                      key={key}
                      date={key}
                      header={dateButton(date, true)}
                      onOpen={() => {
                        setSelection(date);
                        setDrawerOpen(true);
                      }}
                      items={dayItems.items.filter((item) => item.date === key)}
                      api={dayItems}
                      className={cn(
                        "group/cell min-w-0 border-r border-b [&:nth-child(7n)]:border-r-0 [&:nth-last-child(-n+7)]:border-b-0",
                        key === todayKey && "bg-calendar-accent/5",
                      )}
                    />
                  );
                })}
              </div>
            </div>
          </>
        ) : (
          <>
            {view === "week" && (
              <div className="divide-y sm:hidden">
                {dates.map((date) => agendaDay(date))}
              </div>
            )}
            <div
              role="group"
              aria-label={`${view === "week" ? "Weekly" : "Daily"} checklists`}
              aria-describedby="calendar-keyboard-help"
              className={cn(
                "overflow-x-auto",
                view === "week" && "hidden sm:block",
              )}
            >
              <div className={cn(view === "week" && "min-w-[640px]")}>
                <div
                  className="grid border-b"
                  style={{
                    gridTemplateColumns: `repeat(${dates.length}, minmax(0, 1fr))`,
                  }}
                >
                  {dates.map((date) => (
                    <div
                      key={dateKey(date)}
                      className="border-l first:border-l-0"
                    >
                      {dateButton(date)}
                    </div>
                  ))}
                </div>
                <div
                  className="grid"
                  style={{
                    gridTemplateColumns: `repeat(${dates.length}, minmax(0, 1fr))`,
                    height: "max(24rem, calc(100dvh - 21rem))",
                  }}
                >
                  {dates.map((date) => {
                    const key = dateKey(date);
                    const dayList = dayItems.items
                      .filter((item) => item.date === key)
                      .sort((a, b) => a.position - b.position);
                    const done = dayList.filter(
                      (item) => item.isCompleted,
                    ).length;
                    return (
                      <DayCell
                        key={key}
                        date={key}
                        header={
                          <button
                            type="button"
                            onClick={() => {
                              setSelection(date);
                              setDrawerOpen(true);
                            }}
                            className="text-secondary hover:text-foreground focus-visible:ring-completion-ring flex-1 rounded px-2 py-1 text-left text-xs outline-none focus-visible:ring-2"
                          >
                            {dayList.length
                              ? `${done} / ${dayList.length} done`
                              : "Open day"}
                          </button>
                        }
                        onOpen={() => {
                          setSelection(date);
                          setDrawerOpen(true);
                        }}
                        items={dayList}
                        api={dayItems}
                        className={cn(
                          "group/cell min-w-0 border-l first:border-l-0",
                          key === todayKey && "bg-calendar-accent/5",
                        )}
                      />
                    );
                  })}
                </div>
              </div>
            </div>
          </>
        )}
      </div>

      <div className="hidden flex-wrap items-center justify-between gap-3 text-sm sm:flex">
        <p className="text-secondary" aria-live="polite">
          {weekdays[selected.getDay()]},{" "}
          {selected.toLocaleDateString(dateLocale(preferences.dateFormat), {
            year: "numeric",
            month: "2-digit",
            day: "2-digit",
          })}
        </p>
        {view !== "day" && (
          <Button
            variant="ghost"
            className="border"
            onClick={() => setView("day")}
          >
            View selected day
          </Button>
        )}
      </div>
      {dayItems.error && !drawerOpen && (
        <p role="alert" className="text-missed text-sm">
          {dayItems.error}
        </p>
      )}
      {drawerOpen && (
        <DayDrawer
          key={selectedKey}
          date={selectedKey}
          label={fullDate(selected)}
          items={dayItems.items
            .filter((item) => item.date === selectedKey)
            .sort((a, b) => a.position - b.position)}
          note={dayItems.notes.find((note) => note.date === selectedKey)}
          api={dayItems}
          onClose={closeDrawer}
        />
      )}
      <p
        id="calendar-keyboard-help"
        className="text-muted hidden text-xs leading-5 sm:block"
      >
        On a date: use arrow keys to move, Home / End for the week’s edges, and
        Page Up / Down for the previous or next {view}.
        {view !== "day" && " Choose “View selected day” to open a date."}{" "}
        Timezone: {preferences.timezone}.
      </p>
    </section>
  );
}
