import {
  boolean,
  index,
  integer,
  pgTable,
  primaryKey,
  text,
  timestamp,
  unique,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { itemCategories } from "@/types/calendar";
import { user } from "./auth";

export const calendarItem = pgTable(
  "calendar_item",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    date: text("date").notNull(),
    title: text("title").notNull(),
    isCompleted: boolean("is_completed").notNull().default(false),
    isLocked: boolean("is_locked").notNull().default(false),
    category: text("category").notNull().default("task"),
    priority: text("priority", { enum: ["high", "medium", "low"] }),
    time: text("time"),
    position: integer("position").notNull().default(0),
    version: integer("version").notNull().default(1),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    unique("calendar_item_owner_id_unique").on(table.userId, table.id),
    index("calendar_item_owner_date_idx").on(table.userId, table.date),
  ],
);

export const dayNote = pgTable(
  "day_note",
  {
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    date: text("date").notNull(),
    body: text("body").notNull().default(""),
    version: integer("version").notNull().default(1),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [primaryKey({ columns: [table.userId, table.date] })],
);

export const itemCategory = pgTable(
  "item_category",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    color: text("color", { enum: itemCategories }).notNull(),
    version: integer("version").notNull().default(1),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    unique("item_category_owner_id_unique").on(table.userId, table.id),
    uniqueIndex("item_category_owner_name_unique").on(
      table.userId,
      sql`lower(${table.name})`,
    ),
  ],
);
