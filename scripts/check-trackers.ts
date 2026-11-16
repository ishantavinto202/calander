// Run: node --import tsx scripts/check-trackers.ts
// Add --database to check the configured DB using two temporary users, removed in finally.
import assert from "node:assert/strict";
import {
  commandSchema,
  validateFieldChanges,
  type TrackerField,
  type TrackerCommand,
} from "../src/features/trackers/validation";

const field: TrackerField = {
  id: crypto.randomUUID(),
  label: "Completed",
  type: "checkbox",
  archived: false,
};
const create: Extract<TrackerCommand, { op: "saveTracker" }> = {
  op: "saveTracker",
  version: 0,
  name: "Reading",
  description: "",
  kind: "custom",
  icon: "book",
  color: "blue",
  fields: [field],
  tagIds: [],
};
assert.ok(commandSchema.safeParse(create).success);
assert.equal(
  commandSchema.safeParse({ ...create, fields: [field, field] }).success,
  false,
);
assert.equal(
  commandSchema.safeParse({ ...create, fields: [{ ...field, type: "script" }] })
    .success,
  false,
);
assert.equal(
  commandSchema.safeParse({ ...create, name: "   " }).success,
  false,
);
assert.equal(
  commandSchema.safeParse({ ...create, tagIds: ["not-a-uuid"] }).success,
  false,
);
assert.equal(
  validateFieldChanges([field], [{ ...field, label: "Read", archived: true }]),
  null,
);
assert.ok(validateFieldChanges([field], []));
assert.ok(validateFieldChanges([field], [{ ...field, type: "number" }]));
assert.equal(
  "userId" in commandSchema.parse({ ...create, userId: "other-user" }),
  false,
);
console.log("Tracker validation checks passed.");

async function checkDatabase() {
  const { config } = await import("dotenv");
  config({ path: [".env.local", ".env"], quiet: true });
  const [{ db }, { user }, { inArray }, { getTrackerData, mutateTrackerData }] =
    await Promise.all([
      import("../src/db"),
      import("../src/db/schema"),
      import("drizzle-orm"),
      import("../src/features/trackers/data"),
    ]);
  const owner = crypto.randomUUID(),
    other = crypto.randomUUID();
  await db.insert(user).values(
    [owner, other].map((id) => ({
      id,
      name: "Temporary tracker check",
      email: `${id}@example.invalid`,
    })),
  );
  try {
    await mutateTrackerData(owner, {
      op: "saveTag",
      name: "Health",
      color: "green",
    });
    await mutateTrackerData(owner, {
      op: "saveTag",
      name: "Routine",
      color: "blue",
    });
    await mutateTrackerData(other, {
      op: "saveTag",
      name: "Health",
      color: "pink",
    });
    let data = await getTrackerData(owner);
    const health = data.tags.find((tag) => tag.name === "Health")!,
      routine = data.tags.find((tag) => tag.name === "Routine")!;
    const foreignTag = (await getTrackerData(other)).tags[0];
    await assert.rejects(() =>
      mutateTrackerData(owner, {
        op: "saveTag",
        name: "HEALTH",
        color: "blue",
      }),
    );
    await assert.rejects(() =>
      mutateTrackerData(owner, { ...create, tagIds: [foreignTag.id] }),
    );
    assert.equal((await getTrackerData(owner)).trackers.length, 0);
    await mutateTrackerData(owner, {
      ...create,
      tagIds: [health.id, routine.id],
    });
    data = await getTrackerData(owner);
    let item = data.trackers[0];
    assert.equal(item.tagIds.length, 2);
    assert.deepEqual(item.fields, [field]);
    assert.equal((await getTrackerData(other)).trackers.length, 0);
    const edit = {
      ...create,
      id: item.id,
      version: item.version,
      tagIds: item.tagIds,
    };
    await assert.rejects(() => mutateTrackerData(other, edit));
    await assert.rejects(() =>
      mutateTrackerData(other, {
        op: "deleteTracker",
        id: item.id,
        version: item.version,
        confirmation: item.name,
      }),
    );
    await assert.rejects(() =>
      mutateTrackerData(owner, { ...edit, fields: [] }),
    );
    await assert.rejects(() =>
      mutateTrackerData(owner, {
        ...edit,
        fields: [{ ...field, type: "text" }],
      }),
    );
    await mutateTrackerData(owner, {
      ...edit,
      fields: [{ ...field, label: "Read", archived: true }],
      tagIds: [health.id],
    });
    await assert.rejects(() =>
      mutateTrackerData(owner, {
        ...edit,
        name: "Stale edit",
        tagIds: [routine.id],
      }),
    );
    item = (await getTrackerData(owner)).trackers[0];
    assert.equal(item.fields[0].archived, true);
    assert.equal(item.fields[0].id, field.id);
    assert.deepEqual(item.tagIds, [health.id]);
    await mutateTrackerData(owner, {
      op: "archiveTracker",
      id: item.id,
      version: item.version,
      archived: true,
    });
    item = (await getTrackerData(owner)).trackers[0];
    assert.equal(item.archived, true);
    assert.equal(item.fields.length, 1);
    await mutateTrackerData(owner, {
      op: "archiveTracker",
      id: item.id,
      version: item.version,
      archived: false,
    });
    await mutateTrackerData(owner, {
      ...create,
      name: "Exercise",
      kind: "gym",
      tagIds: [health.id, routine.id],
    });
    await assert.rejects(() =>
      mutateTrackerData(other, {
        op: "mergeTags",
        sourceId: health.id,
        targetId: foreignTag.id,
        confirmation: health.name,
      }),
    );
    await mutateTrackerData(owner, {
      op: "mergeTags",
      sourceId: health.id,
      targetId: routine.id,
      confirmation: health.name,
    });
    data = await getTrackerData(owner);
    assert.equal(data.tags.length, 1);
    assert.equal(data.trackers.length, 2);
    for (const tracker of data.trackers)
      assert.deepEqual(tracker.tagIds, [routine.id]);
    await mutateTrackerData(owner, {
      op: "saveTag",
      id: routine.id,
      name: "Daily",
      color: "purple",
    });
    assert.equal((await getTrackerData(owner)).tags[0].name, "Daily");
    await mutateTrackerData(owner, {
      op: "deleteTag",
      id: routine.id,
      confirmation: "Daily",
    });
    data = await getTrackerData(owner);
    assert.equal(data.trackers.length, 2);
    assert.ok(data.trackers.every((tracker) => tracker.tagIds.length === 0));
    item = data.trackers.find((tracker) => tracker.id === item.id)!;
    await assert.rejects(() =>
      mutateTrackerData(owner, {
        op: "deleteField",
        id: item.id,
        version: item.version,
        fieldId: field.id,
        confirmation: "wrong",
      }),
    );
    await mutateTrackerData(owner, {
      op: "deleteField",
      id: item.id,
      version: item.version,
      fieldId: field.id,
      confirmation: "Read",
    });
    item = (await getTrackerData(owner)).trackers.find(
      (tracker) => tracker.id === item.id,
    )!;
    assert.equal(item.fields.length, 0);
    await assert.rejects(() =>
      mutateTrackerData(owner, {
        op: "deleteTracker",
        id: item.id,
        version: item.version,
        confirmation: "wrong",
      }),
    );
    await mutateTrackerData(owner, {
      op: "deleteTracker",
      id: item.id,
      version: item.version,
      confirmation: item.name,
    });
    assert.equal((await getTrackerData(owner)).trackers.length, 1);
    assert.equal((await getTrackerData(other)).tags.length, 1);
    console.log(
      "Database checks passed: CRUD, ownership, field preservation, stale-edit rejection, tag merging/deduplication, and confirmed deletion.",
    );
  } finally {
    await db.delete(user).where(inArray(user.id, [owner, other]));
    console.log("Temporary check users and their tracker data removed.");
  }
}
if (process.argv.includes("--database"))
  checkDatabase().catch(() => {
    console.error(
      "Tracker database check failed. Inspect the check assertions and database connectivity.",
    );
    process.exitCode = 1;
  });
