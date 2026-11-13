import { sql } from "drizzle-orm";
import {
  boolean,
  foreignKey,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  text,
  timestamp,
  unique,
  uniqueIndex,
  index,
} from "drizzle-orm/pg-core";
import { user } from "./auth";
import type { TrackerField } from "@/features/trackers/validation";
import type {
  PauseRange,
  ScheduleSnapshot,
} from "@/features/schedules/validation";

export const tracker = pgTable(
  "tracker",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    description: text("description").notNull().default(""),
    kind: text("kind", { enum: ["medication", "gym", "custom"] }).notNull(),
    icon: text("icon", {
      enum: ["check", "pill", "dumbbell", "book", "droplet", "heart"],
    }).notNull(),
    color: text("color", {
      enum: ["blue", "green", "purple", "orange", "pink", "slate"],
    }).notNull(),
    fields: jsonb("fields").$type<TrackerField[]>().notNull().default([]),
    archived: boolean("archived").notNull().default(false),
    version: integer("version").notNull().default(1),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    unique("tracker_owner_id_unique").on(table.userId, table.id),
    index("tracker_owner_idx").on(table.userId),
  ],
);

export const tag = pgTable(
  "tag",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    color: text("color", {
      enum: ["blue", "green", "purple", "orange", "pink", "slate"],
    }).notNull(),
  },
  (table) => [
    unique("tag_owner_id_unique").on(table.userId, table.id),
    uniqueIndex("tag_owner_name_unique").on(
      table.userId,
      sql`lower(${table.name})`,
    ),
  ],
);

export const trackerTag = pgTable(
  "tracker_tag",
  {
    userId: text("user_id").notNull(),
    trackerId: text("tracker_id").notNull(),
    tagId: text("tag_id").notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.trackerId, table.tagId] }),
    foreignKey({
      columns: [table.userId, table.trackerId],
      foreignColumns: [tracker.userId, tracker.id],
    }).onDelete("cascade"),
    foreignKey({
      columns: [table.userId, table.tagId],
      foreignColumns: [tag.userId, tag.id],
    }).onDelete("cascade"),
    index("tracker_tag_owner_tag_idx").on(table.userId, table.tagId),
  ],
);

export const trackerSchedule = pgTable(
  "tracker_schedule",
  {
    id: text("id").primaryKey(),
    userId: text("user_id").notNull(),
    trackerId: text("tracker_id").notNull(),
    seriesId: text("series_id").notNull(),
    revision: integer("revision").notNull(),
    validFrom: text("valid_from").notNull(),
    validTo: text("valid_to"),
    startDate: text("start_date").notNull(),
    endDate: text("end_date"),
    weekdays: jsonb("weekdays").$type<number[]>().notNull(),
    times: jsonb("times").$type<string[]>().notNull(),
    pauses: jsonb("pauses").$type<PauseRange[]>().notNull().default([]),
    snapshot: jsonb("snapshot").$type<ScheduleSnapshot>().notNull(),
    version: integer("version").notNull().default(1),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    unique("schedule_owner_id_unique").on(table.userId, table.id),
    unique("schedule_series_revision_unique").on(
      table.userId,
      table.seriesId,
      table.revision,
    ),
    uniqueIndex("schedule_active_tracker_unique")
      .on(table.userId, table.trackerId)
      .where(sql`${table.validTo} is null`),
    foreignKey({
      columns: [table.userId, table.trackerId],
      foreignColumns: [tracker.userId, tracker.id],
    }).onDelete("cascade"),
    index("schedule_owner_date_idx").on(table.userId, table.validFrom),
  ],
);

export const trackerEntry = pgTable(
  "tracker_entry",
  {
    id: text("id").primaryKey(),
    userId: text("user_id").notNull(),
    trackerId: text("tracker_id").notNull(),
    scheduleId: text("schedule_id").notNull(),
    seriesId: text("series_id").notNull(),
    dueDate: text("due_date").notNull(),
    dueTime: text("due_time").notNull(),
    status: text("status", { enum: ["completed", "skipped"] }).notNull(),
    occurredAt: timestamp("occurred_at", { withTimezone: true }),
    notes: text("notes").notNull().default(""),
    values: jsonb("values")
      .$type<Record<string, boolean | number | string>>()
      .notNull()
      .default({}),
    snapshot: jsonb("snapshot").$type<ScheduleSnapshot>().notNull(),
    version: integer("version").notNull().default(1),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    unique("entry_owner_id_unique").on(table.userId, table.id),
    unique("entry_occurrence_unique").on(
      table.userId,
      table.seriesId,
      table.dueDate,
      table.dueTime,
    ),
    foreignKey({
      columns: [table.userId, table.trackerId],
      foreignColumns: [tracker.userId, tracker.id],
    }).onDelete("cascade"),
    foreignKey({
      columns: [table.userId, table.scheduleId],
      foreignColumns: [trackerSchedule.userId, trackerSchedule.id],
    }).onDelete("cascade"),
    index("entry_owner_date_idx").on(table.userId, table.dueDate),
  ],
);
