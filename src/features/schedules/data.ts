import { and, asc, eq, gte, isNull, lte, or, sql } from "drizzle-orm";
import { db } from "@/db";
import { tracker, trackerEntry, trackerSchedule } from "@/db/schema";
import { shiftDateKey } from "./dates";
import {
  isDateScheduled,
  validateFieldValues,
  type EntryCommand,
  type ScheduleCommand,
  type ScheduleSnapshot,
} from "./validation";

export class ScheduleInputError extends Error {}

function postgresCode(error: unknown): string | undefined {
  if (!error || typeof error !== "object") return undefined;
  const value = error as { code?: string; cause?: unknown };
  return value.code ?? postgresCode(value.cause);
}

function snapshotTracker(item: typeof tracker.$inferSelect): ScheduleSnapshot {
  return {
    trackerName: item.name,
    trackerKind: item.kind,
    trackerIcon: item.icon,
    trackerColor: item.color,
    fields: item.fields,
  };
}

export async function getDayData(userId: string, date: string) {
  const [trackers, schedules, activeSchedules, entries] = await Promise.all([
    db
      .select()
      .from(tracker)
      .where(eq(tracker.userId, userId))
      .orderBy(asc(tracker.createdAt)),
    db
      .select()
      .from(trackerSchedule)
      .where(
        and(
          eq(trackerSchedule.userId, userId),
          lte(trackerSchedule.validFrom, date),
          or(
            isNull(trackerSchedule.validTo),
            gte(trackerSchedule.validTo, date),
          ),
          lte(trackerSchedule.startDate, date),
          or(
            isNull(trackerSchedule.endDate),
            gte(trackerSchedule.endDate, date),
          ),
        ),
      ),
    db
      .select()
      .from(trackerSchedule)
      .where(
        and(
          eq(trackerSchedule.userId, userId),
          isNull(trackerSchedule.validTo),
        ),
      ),
    db
      .select()
      .from(trackerEntry)
      .where(
        and(eq(trackerEntry.userId, userId), eq(trackerEntry.dueDate, date)),
      ),
  ]);
  const trackerById = new Map(trackers.map((item) => [item.id, item]));
  const scheduleById = new Map(
    [...schedules, ...activeSchedules].map((item) => [item.id, item]),
  );
  const entryByOccurrence = new Map(
    entries.map((entry) => [`${entry.seriesId}:${entry.dueTime}`, entry]),
  );
  const occurrences = schedules
    .filter((schedule) => isDateScheduled(schedule, date))
    .flatMap((schedule) =>
      schedule.times.map((time) => {
        const entry = entryByOccurrence.get(`${schedule.seriesId}:${time}`);
        const currentTracker = trackerById.get(schedule.trackerId);
        return {
          schedule,
          entry: entry ?? null,
          trackerArchived: currentTracker?.archived ?? true,
          snapshot: entry?.snapshot ?? {
            ...schedule.snapshot,
            ...(currentTracker
              ? {
                  trackerName: currentTracker.name,
                  trackerKind: currentTracker.kind,
                  trackerIcon: currentTracker.icon,
                  trackerColor: currentTracker.color,
                  fields: currentTracker.fields,
                }
              : {}),
          },
          dueDate: date,
          dueTime: time,
        };
      }),
    )
    .filter((item) => item.entry || !item.trackerArchived);
  for (const entry of entries) {
    if (
      occurrences.some(
        (item) =>
          item.schedule.seriesId === entry.seriesId &&
          item.dueTime === entry.dueTime,
      )
    )
      continue;
    const schedule = scheduleById.get(entry.scheduleId);
    if (!schedule) continue;
    occurrences.push({
      schedule,
      entry,
      trackerArchived: trackerById.get(entry.trackerId)?.archived ?? true,
      snapshot: entry.snapshot,
      dueDate: entry.dueDate,
      dueTime: entry.dueTime,
    });
  }
  occurrences.sort((a, b) => a.dueTime.localeCompare(b.dueTime));
  return {
    trackers: trackers.filter((item) => !item.archived),
    schedules: activeSchedules,
    occurrences,
  };
}

export type DayData = Awaited<ReturnType<typeof getDayData>>;

export async function mutateSchedule(userId: string, command: ScheduleCommand) {
  if (command.op === "saveSchedule") {
    const ownedTracker = (
      await db
        .select()
        .from(tracker)
        .where(
          and(eq(tracker.id, command.trackerId), eq(tracker.userId, userId)),
        )
    )[0];
    if (!ownedTracker || ownedTracker.archived)
      throw new ScheduleInputError("That tracker is unavailable or archived.");
    const current = command.scheduleId
      ? (
          await db
            .select()
            .from(trackerSchedule)
            .where(
              and(
                eq(trackerSchedule.id, command.scheduleId),
                eq(trackerSchedule.userId, userId),
                eq(trackerSchedule.trackerId, command.trackerId),
                isNull(trackerSchedule.validTo),
              ),
            )
        )[0]
      : undefined;
    if (
      (command.scheduleId &&
        (!current || current.version !== command.version)) ||
      (!command.scheduleId && command.version !== 0)
    )
      throw new ScheduleInputError(
        "This schedule changed or is unavailable. Reload before editing.",
      );
    const weekdays = [...command.weekdays].sort((a, b) => a - b);
    const times = [...command.times].sort();
    const newId = crypto.randomUUID();
    const seriesId = current?.seriesId ?? crypto.randomUUID();
    const revision = (current?.revision ?? 0) + 1;
    const snapshot = snapshotTracker(ownedTracker);
    if (current) {
      if (current.validFrom === command.effectiveDate) {
        const updated = await db
          .update(trackerSchedule)
          .set({
            startDate: command.startDate,
            endDate: command.endDate,
            weekdays,
            times,
            snapshot,
            version: command.version + 1,
            updatedAt: new Date(),
          })
          .where(
            and(
              eq(trackerSchedule.id, current.id),
              eq(trackerSchedule.userId, userId),
              eq(trackerSchedule.version, command.version),
              isNull(trackerSchedule.validTo),
            ),
          )
          .returning({ id: trackerSchedule.id });
        if (!updated.length)
          throw new ScheduleInputError(
            "This schedule changed. Reload before editing.",
          );
        return;
      }
      const result = await db.execute(sql`
        WITH closed AS (
          UPDATE tracker_schedule
          SET valid_to=${shiftDateKey(command.effectiveDate, -1)},
              version=version+1, updated_at=now()
          WHERE id=${current.id} AND user_id=${userId}
            AND version=${command.version} AND valid_to IS NULL
          RETURNING id
        )
        INSERT INTO tracker_schedule
          (id, user_id, tracker_id, series_id, revision, valid_from,
           start_date, end_date, weekdays, times, pauses, snapshot)
        SELECT ${newId}, ${userId}, ${command.trackerId}, ${seriesId},
          ${revision}, ${command.effectiveDate}, ${command.startDate},
          ${command.endDate}, ${JSON.stringify(weekdays)}::jsonb,
          ${JSON.stringify(times)}::jsonb, ${JSON.stringify(current.pauses)}::jsonb,
          ${JSON.stringify(snapshot)}::jsonb
        FROM closed RETURNING id
      `);
      if (!result.rows.length)
        throw new ScheduleInputError(
          "This schedule changed. Reload before editing.",
        );
      return;
    }
    try {
      await db.insert(trackerSchedule).values({
        id: newId,
        userId,
        trackerId: command.trackerId,
        seriesId,
        revision,
        validFrom: command.effectiveDate,
        startDate: command.startDate,
        endDate: command.endDate,
        weekdays,
        times,
        pauses: [],
        snapshot,
      });
    } catch (error) {
      if (postgresCode(error) !== "23505") throw error;
      throw new ScheduleInputError(
        "This tracker already has a schedule, or it changed. Reload before editing.",
      );
    }
    return;
  }

  const current = (
    await db
      .select()
      .from(trackerSchedule)
      .where(
        and(
          eq(trackerSchedule.id, command.scheduleId),
          eq(trackerSchedule.userId, userId),
          isNull(trackerSchedule.validTo),
        ),
      )
  )[0];
  if (!current || current.version !== command.version)
    throw new ScheduleInputError(
      "This schedule changed or is unavailable. Reload before editing.",
    );
  const openPause = current.pauses.findLast((pause) => pause.end === null);
  let pauses = current.pauses;
  if (command.op === "pauseSchedule") {
    if (openPause)
      throw new ScheduleInputError("This schedule is already paused.");
    pauses = [...pauses, { start: command.date, end: null }];
  } else {
    if (!openPause)
      throw new ScheduleInputError("This schedule is not paused.");
    if (command.date < openPause.start)
      throw new ScheduleInputError("Resume date cannot be before pause date.");
    pauses = pauses.map((pause) =>
      pause === openPause ? { ...pause, end: command.date } : pause,
    );
  }
  const result = await db
    .update(trackerSchedule)
    .set({ pauses, version: command.version + 1, updatedAt: new Date() })
    .where(
      and(
        eq(trackerSchedule.id, command.scheduleId),
        eq(trackerSchedule.userId, userId),
        eq(trackerSchedule.version, command.version),
      ),
    )
    .returning({ id: trackerSchedule.id });
  if (!result.length)
    throw new ScheduleInputError(
      "This schedule changed. Reload before editing.",
    );
}

export async function mutateEntry(userId: string, command: EntryCommand) {
  if (command.op === "undoEntry") {
    const result = await db
      .delete(trackerEntry)
      .where(
        and(
          eq(trackerEntry.id, command.entryId),
          eq(trackerEntry.userId, userId),
          eq(trackerEntry.version, command.version),
        ),
      )
      .returning({ id: trackerEntry.id });
    if (!result.length)
      throw new ScheduleInputError(
        "This entry changed or is unavailable. Reload before undoing it.",
      );
    return;
  }
  const existing = command.entryId
    ? (
        await db
          .select()
          .from(trackerEntry)
          .where(
            and(
              eq(trackerEntry.id, command.entryId),
              eq(trackerEntry.userId, userId),
            ),
          )
      )[0]
    : undefined;
  const schedule = (
    await db
      .select()
      .from(trackerSchedule)
      .where(
        and(
          eq(trackerSchedule.id, command.scheduleId),
          eq(trackerSchedule.userId, userId),
        ),
      )
  )[0];
  if (!schedule)
    throw new ScheduleInputError(
      "That scheduled item changed or is unavailable. Reload and try again.",
    );
  if (
    command.entryId &&
    (!existing ||
      existing.version !== command.version ||
      existing.scheduleId !== command.scheduleId ||
      existing.dueDate !== command.dueDate ||
      existing.dueTime !== command.dueTime)
  )
    throw new ScheduleInputError(
      "This entry changed or is unavailable. Reload before editing.",
    );
  if (
    !existing &&
    (!isDateScheduled(schedule, command.dueDate) ||
      !schedule.times.includes(command.dueTime))
  )
    throw new ScheduleInputError(
      "That scheduled item changed or is unavailable. Reload and try again.",
    );
  const snapshot = existing?.snapshot ?? schedule.snapshot;
  const valueError = validateFieldValues(snapshot.fields, command.values);
  if (valueError) throw new ScheduleInputError(valueError);
  const occurredAt =
    command.status === "completed"
      ? command.occurredAt
        ? new Date(command.occurredAt)
        : new Date()
      : null;
  if (occurredAt && Number.isNaN(occurredAt.getTime()))
    throw new ScheduleInputError("Choose a valid completion time.");
  if (existing) {
    const result = await db
      .update(trackerEntry)
      .set({
        status: command.status,
        occurredAt,
        notes: command.notes,
        values: command.values,
        version: command.version + 1,
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(trackerEntry.id, existing.id),
          eq(trackerEntry.userId, userId),
          eq(trackerEntry.version, command.version),
        ),
      )
      .returning({ id: trackerEntry.id });
    if (!result.length)
      throw new ScheduleInputError(
        "This entry changed. Reload before editing.",
      );
    return;
  }
  try {
    await db.insert(trackerEntry).values({
      id: crypto.randomUUID(),
      userId,
      trackerId: schedule.trackerId,
      scheduleId: schedule.id,
      seriesId: schedule.seriesId,
      dueDate: command.dueDate,
      dueTime: command.dueTime,
      status: command.status,
      occurredAt,
      notes: command.notes,
      values: command.values,
      snapshot,
    });
  } catch (error) {
    if (postgresCode(error) !== "23505") throw error;
    throw new ScheduleInputError(
      "This occurrence was already logged. Reload before editing it.",
    );
  }
}
