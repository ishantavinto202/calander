CREATE TABLE "tracker_entry" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"tracker_id" text NOT NULL,
	"schedule_id" text NOT NULL,
	"series_id" text NOT NULL,
	"due_date" text NOT NULL,
	"due_time" text NOT NULL,
	"status" text NOT NULL,
	"occurred_at" timestamp with time zone,
	"notes" text DEFAULT '' NOT NULL,
	"values" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"snapshot" jsonb NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "entry_owner_id_unique" UNIQUE("user_id","id"),
	CONSTRAINT "entry_occurrence_unique" UNIQUE("user_id","series_id","due_date","due_time")
);
--> statement-breakpoint
CREATE TABLE "tracker_schedule" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"tracker_id" text NOT NULL,
	"series_id" text NOT NULL,
	"revision" integer NOT NULL,
	"valid_from" text NOT NULL,
	"valid_to" text,
	"start_date" text NOT NULL,
	"end_date" text,
	"weekdays" jsonb NOT NULL,
	"times" jsonb NOT NULL,
	"pauses" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"snapshot" jsonb NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "schedule_owner_id_unique" UNIQUE("user_id","id"),
	CONSTRAINT "schedule_series_revision_unique" UNIQUE("user_id","series_id","revision")
);
--> statement-breakpoint
ALTER TABLE "tracker_entry" ADD CONSTRAINT "tracker_entry_user_id_tracker_id_tracker_user_id_id_fk" FOREIGN KEY ("user_id","tracker_id") REFERENCES "public"."tracker"("user_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tracker_entry" ADD CONSTRAINT "tracker_entry_user_id_schedule_id_tracker_schedule_user_id_id_fk" FOREIGN KEY ("user_id","schedule_id") REFERENCES "public"."tracker_schedule"("user_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tracker_schedule" ADD CONSTRAINT "tracker_schedule_user_id_tracker_id_tracker_user_id_id_fk" FOREIGN KEY ("user_id","tracker_id") REFERENCES "public"."tracker"("user_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "entry_owner_date_idx" ON "tracker_entry" USING btree ("user_id","due_date");--> statement-breakpoint
CREATE UNIQUE INDEX "schedule_active_tracker_unique" ON "tracker_schedule" USING btree ("user_id","tracker_id") WHERE "tracker_schedule"."valid_to" is null;--> statement-breakpoint
CREATE INDEX "schedule_owner_date_idx" ON "tracker_schedule" USING btree ("user_id","valid_from");