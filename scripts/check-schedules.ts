// Run: node --import tsx scripts/check-schedules.ts
// Add --database after migrating to exercise ownership, revisions, and entries.
import assert from "node:assert/strict";
import {
  entryCommandSchema,
  isDateScheduled,
  scheduleCommandSchema,
} from "../src/features/schedules/validation";

const sample = {
  validFrom: "2026-09-01",
  validTo: null,
  startDate: "2026-09-01",
  endDate: null,
  weekdays: [1, 3, 5],
  pauses: [{ start: "2026-09-07", end: "2026-09-09" }],
};
assert.equal(isDateScheduled(sample, "2026-09-02"), true);
assert.equal(isDateScheduled(sample, "2026-09-07"), false);
assert.equal(isDateScheduled(sample, "2026-09-09"), true);
assert.equal(isDateScheduled(sample, "2026-09-10"), false);
assert.equal(
  scheduleCommandSchema.safeParse({
    op: "saveSchedule",
    trackerId: crypto.randomUUID(),
    version: 0,
    effectiveDate: "2026-09-01",
    startDate: "2026-09-01",
    endDate: null,
    weekdays: [1],
    times: ["08:00", "20:00"],
  }).success,
  true,
);
assert.equal(
  scheduleCommandSchema.safeParse({
    op: "saveSchedule",
    trackerId: crypto.randomUUID(),
    version: 0,
    effectiveDate: "2026-09-01",
    startDate: "2026-09-01",
    endDate: null,
    weekdays: [1, 1],
    times: ["25:00"],
  }).success,
  false,
);
assert.equal(
  scheduleCommandSchema.safeParse({
    op: "saveSchedule",
    trackerId: crypto.randomUUID(),
    version: 0,
    effectiveDate: "2026-09-01",
    startDate: "2026-02-31",
    endDate: null,
    weekdays: [1],
    times: ["08:00"],
  }).success,
  false,
);
assert.equal(
  entryCommandSchema.safeParse({
    op: "saveEntry",
    version: 0,
    scheduleId: crypto.randomUUID(),
    dueDate: "2026-09-01",
    dueTime: "08:00",
    status: "completed",
    occurredAt: "not-a-date",
    notes: "",
    values: {},
  }).success,
  false,
);
console.log("Schedule validation checks passed.");

async function checkDatabase() {
  const { config } = await import("dotenv");
  config({ path: [".env.local", ".env"], quiet: true });
  const [
    { db },
    { tracker, trackerEntry, trackerSchedule, user },
    { and, eq },
    { getDayData, mutateEntry, mutateSchedule },
  ] = await Promise.all([
    import("../src/db"),
    import("../src/db/schema"),
    import("drizzle-orm"),
    import("../src/features/schedules/data"),
  ]);
  const owner = crypto.randomUUID();
  const other = crypto.randomUUID();
  const trackerId = crypto.randomUUID();
  const otherTrackerId = crypto.randomUUID();
  const fieldId = crypto.randomUUID();
  await db.insert(user).values(
    [owner, other].map((id) => ({
      id,
      name: "Temporary schedule check",
      email: `${id}@example.invalid`,
    })),
  );
  try {
    await db.insert(tracker).values([
      {
        id: trackerId,
        userId: owner,
        name: "Medication",
        description: "",
        kind: "medication",
        icon: "pill",
        color: "green",
        fields: [
          { id: fieldId, label: "Taken", type: "checkbox", archived: false },
        ],
      },
      {
        id: otherTrackerId,
        userId: other,
        name: "Foreign",
        description: "",
        kind: "custom",
        icon: "check",
        color: "blue",
        fields: [],
      },
    ]);
    const create = {
      op: "saveSchedule" as const,
      trackerId,
      version: 0,
      effectiveDate: "2026-09-01",
      startDate: "2026-09-01",
      endDate: null,
      weekdays: [0, 1, 2, 3, 4, 5, 6],
      times: ["08:00", "20:00"],
    };
    await mutateSchedule(owner, create);
    await assert.rejects(() => mutateSchedule(other, create));
    let day = await getDayData(owner, "2026-09-02");
    assert.equal(day.occurrences.length, 2);
    let active = day.schedules[0];
    await mutateSchedule(owner, {
      op: "pauseSchedule",
      scheduleId: active.id,
      version: active.version,
      date: "2026-09-05",
    });
    assert.equal((await getDayData(owner, "2026-09-06")).occurrences.length, 0);
    active = (await getDayData(owner, "2026-09-06")).schedules[0];
    await mutateSchedule(owner, {
      op: "resumeSchedule",
      scheduleId: active.id,
      version: active.version,
      date: "2026-09-07",
    });
    assert.equal((await getDayData(owner, "2026-09-07")).occurrences.length, 2);
    active = (await getDayData(owner, "2026-09-08")).schedules[0];
    await mutateEntry(owner, {
      op: "saveEntry",
      version: 0,
      scheduleId: active.id,
      dueDate: "2026-09-08",
      dueTime: "08:00",
      status: "completed",
      occurredAt: "2026-09-08T02:20:00.000Z",
      notes: "with breakfast",
      values: { [fieldId]: true },
    });
    await assert.rejects(() =>
      mutateEntry(owner, {
        op: "saveEntry",
        version: 0,
        scheduleId: active.id,
        dueDate: "2026-09-08",
        dueTime: "08:00",
        status: "completed",
        occurredAt: null,
        notes: "duplicate",
        values: {},
      }),
    );
    let logged = (await getDayData(owner, "2026-09-08")).occurrences.find(
      (item) => item.dueTime === "08:00",
    )!.entry!;
    await assert.rejects(() =>
      mutateEntry(other, {
        op: "undoEntry",
        entryId: logged.id,
        version: logged.version,
      }),
    );
    await mutateSchedule(owner, {
      ...create,
      scheduleId: active.id,
      version: active.version,
      effectiveDate: "2026-09-10",
      times: ["10:00"],
    });
    let revisions = await db
      .select()
      .from(trackerSchedule)
      .where(
        and(
          eq(trackerSchedule.userId, owner),
          eq(trackerSchedule.trackerId, trackerId),
        ),
      );
    assert.equal(revisions.length, 2);
    assert.equal(
      revisions.find((item) => item.id === active.id)!.validTo,
      "2026-09-09",
    );
    active = (await getDayData(owner, "2026-09-10")).schedules[0];
    await mutateEntry(owner, {
      op: "saveEntry",
      version: 0,
      scheduleId: active.id,
      dueDate: "2026-09-10",
      dueTime: "10:00",
      status: "completed",
      occurredAt: null,
      notes: "",
      values: {},
    });
    await mutateSchedule(owner, {
      ...create,
      scheduleId: active.id,
      version: active.version,
      effectiveDate: "2026-09-10",
      times: ["11:00"],
    });
    revisions = await db
      .select()
      .from(trackerSchedule)
      .where(eq(trackerSchedule.userId, owner));
    assert.equal(revisions.length, 2);
    day = await getDayData(owner, "2026-09-10");
    assert.deepEqual(
      day.occurrences.map((item) => item.dueTime),
      ["10:00", "11:00"],
    );
    logged = day.occurrences.find((item) => item.dueTime === "10:00")!.entry!;
    await mutateEntry(owner, {
      op: "saveEntry",
      entryId: logged.id,
      version: logged.version,
      scheduleId: active.id,
      dueDate: logged.dueDate,
      dueTime: logged.dueTime,
      status: "skipped",
      occurredAt: null,
      notes: "corrected",
      values: {},
    });
    logged = (
      await db.select().from(trackerEntry).where(eq(trackerEntry.id, logged.id))
    )[0];
    assert.equal(logged.status, "skipped");
    assert.equal(logged.notes, "corrected");
    await mutateEntry(owner, {
      op: "undoEntry",
      entryId: logged.id,
      version: logged.version,
    });
    assert.deepEqual(
      (await getDayData(owner, "2026-09-10")).occurrences.map(
        (item) => item.dueTime,
      ),
      ["11:00"],
    );
    console.log("Schedule database checks passed.");
  } finally {
    await db.delete(user).where(eq(user.id, owner));
    await db.delete(user).where(eq(user.id, other));
  }
}

if (process.argv.includes("--database"))
  checkDatabase().catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
