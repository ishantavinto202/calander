import { and, asc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { tag, tracker, trackerTag } from "@/db/schema";
import { validateFieldChanges, type TrackerCommand } from "./validation";

export class TrackerInputError extends Error {}

export async function getTrackerData(userId: string) {
  // ponytail: load all trackers and join in O(trackers × links); use an indexed lookup and pagination for thousands of trackers.
  const [trackers, tags, links] = await Promise.all([
    db
      .select()
      .from(tracker)
      .where(eq(tracker.userId, userId))
      .orderBy(asc(tracker.createdAt)),
    db.select().from(tag).where(eq(tag.userId, userId)).orderBy(asc(tag.name)),
    db.select().from(trackerTag).where(eq(trackerTag.userId, userId)),
  ]);
  return {
    trackers: trackers.map((item) => ({
      ...item,
      tagIds: links
        .filter((link) => link.trackerId === item.id)
        .map((link) => link.tagId),
    })),
    tags,
  };
}
export type TrackerData = Awaited<ReturnType<typeof getTrackerData>>;

export async function mutateTrackerData(
  userId: string,
  command: TrackerCommand,
) {
  if (command.op === "saveTracker" || command.op === "deleteField") {
    const existing = command.id
      ? (
          await db
            .select()
            .from(tracker)
            .where(and(eq(tracker.id, command.id), eq(tracker.userId, userId)))
        )[0]
      : undefined;
    if (command.id && (!existing || existing.version !== command.version))
      throw new TrackerInputError(
        "This tracker changed or is unavailable. Reload before editing.",
      );
    if (command.op === "deleteField") {
      const field = existing!.fields.find(
        (field) => field.id === command.fieldId,
      );
      if (!field || field.label !== command.confirmation)
        throw new TrackerInputError(
          "The field name does not match. Reload and try again.",
        );
      const result = await db
        .update(tracker)
        .set({
          fields: existing!.fields.filter(
            (field) => field.id !== command.fieldId,
          ),
          version: command.version + 1,
          updatedAt: new Date(),
        })
        .where(
          and(
            eq(tracker.id, command.id),
            eq(tracker.userId, userId),
            eq(tracker.version, command.version),
          ),
        )
        .returning({ id: tracker.id });
      if (!result.length)
        throw new TrackerInputError(
          "This tracker changed. Reload before editing.",
        );
      return;
    }
    if (existing) {
      const error = validateFieldChanges(existing.fields, command.fields);
      if (error) throw new TrackerInputError(error);
      if (existing.kind !== command.kind)
        throw new TrackerInputError("A tracker’s category cannot change.");
    }
    const id = command.id ?? crypto.randomUUID();
    const tagIds = sql`ARRAY[${sql.join(
      command.tagIds.map((id) => sql`${id}`),
      sql`, `,
    )}]::text[]`;
    const saved = existing
      ? sql`
      UPDATE tracker SET name=${command.name}, description=${command.description}, icon=${command.icon}, color=${command.color}, fields=${JSON.stringify(command.fields)}::jsonb, version=version+1, updated_at=now()
      WHERE id=${id} AND user_id=${userId} AND version=${command.version}
      AND (SELECT count(*) FROM tag WHERE user_id=${userId} AND id=ANY(${tagIds}))=${command.tagIds.length} RETURNING id
    `
      : sql`
      INSERT INTO tracker (id, user_id, name, description, kind, icon, color, fields)
      SELECT ${id}, ${userId}, ${command.name}, ${command.description}, ${command.kind}, ${command.icon}, ${command.color}, ${JSON.stringify(command.fields)}::jsonb
      WHERE (SELECT count(*) FROM tag WHERE user_id=${userId} AND id=ANY(${tagIds}))=${command.tagIds.length} RETURNING id
    `;
    // One statement keeps tracker and tag edits atomic with the Neon HTTP driver.
    const result = await db.execute(sql`WITH saved AS (${saved}),
      removed AS (DELETE FROM tracker_tag WHERE user_id=${userId} AND tracker_id IN (SELECT id FROM saved) AND NOT(tag_id=ANY(${tagIds}))),
      added AS (INSERT INTO tracker_tag (user_id, tracker_id, tag_id) SELECT ${userId}, saved.id, selected.id FROM saved CROSS JOIN unnest(${tagIds}) AS selected(id) ON CONFLICT DO NOTHING)
      SELECT id FROM saved`);
    if (!result.rows.length)
      throw new TrackerInputError(
        "The tracker or its tags changed. Reload and try again.",
      );
    return;
  }
  if (command.op === "archiveTracker" || command.op === "deleteTracker") {
    const where = and(
      eq(tracker.userId, userId),
      eq(tracker.id, command.id),
      eq(tracker.version, command.version),
    );
    const result =
      command.op === "archiveTracker"
        ? await db
            .update(tracker)
            .set({
              archived: command.archived,
              version: command.version + 1,
              updatedAt: new Date(),
            })
            .where(where)
            .returning({ id: tracker.id })
        : await db
            .delete(tracker)
            .where(and(where, eq(tracker.name, command.confirmation)))
            .returning({ id: tracker.id });
    if (!result.length)
      throw new TrackerInputError(
        "The tracker changed, is unavailable, or its name did not match. Reload and try again.",
      );
    return;
  }
  if (command.op === "saveTag") {
    if (command.id) {
      const result = await db
        .update(tag)
        .set({ name: command.name, color: command.color })
        .where(and(eq(tag.id, command.id), eq(tag.userId, userId)))
        .returning({ id: tag.id });
      if (!result.length)
        throw new TrackerInputError("That tag is no longer available.");
    } else
      await db.insert(tag).values({
        id: crypto.randomUUID(),
        userId,
        name: command.name,
        color: command.color,
      });
    return;
  }
  if (command.op === "deleteTag") {
    const result = await db
      .delete(tag)
      .where(
        and(
          eq(tag.id, command.id),
          eq(tag.userId, userId),
          eq(tag.name, command.confirmation),
        ),
      )
      .returning({ id: tag.id });
    if (!result.length)
      throw new TrackerInputError(
        "The tag changed, is unavailable, or its name did not match.",
      );
    return;
  }
  if (command.sourceId === command.targetId)
    throw new TrackerInputError("Choose two different tags to merge.");
  const result =
    await db.execute(sql`WITH source AS (SELECT id FROM tag WHERE id=${command.sourceId} AND user_id=${userId} AND name=${command.confirmation}),
    target AS (SELECT id FROM tag WHERE id=${command.targetId} AND user_id=${userId}),
    copied AS (INSERT INTO tracker_tag (user_id, tracker_id, tag_id)
      SELECT ${userId}, link.tracker_id, target.id FROM tracker_tag link JOIN source ON source.id=link.tag_id CROSS JOIN target
      WHERE link.user_id=${userId} ON CONFLICT DO NOTHING RETURNING tracker_id),
    removed AS (DELETE FROM tag WHERE id IN (SELECT id FROM source) AND user_id=${userId} AND EXISTS(SELECT 1 FROM target) AND (SELECT count(*) FROM copied)>=0 RETURNING id)
    SELECT id FROM removed`);
  if (!result.rows.length)
    throw new TrackerInputError("One of those tags is no longer available.");
}
