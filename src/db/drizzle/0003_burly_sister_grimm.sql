CREATE TABLE "tag" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"name" text NOT NULL,
	"color" text NOT NULL,
	CONSTRAINT "tag_owner_id_unique" UNIQUE("user_id","id")
);
--> statement-breakpoint
CREATE TABLE "tracker" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"name" text NOT NULL,
	"description" text DEFAULT '' NOT NULL,
	"kind" text NOT NULL,
	"icon" text NOT NULL,
	"color" text NOT NULL,
	"fields" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"archived" boolean DEFAULT false NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "tracker_owner_id_unique" UNIQUE("user_id","id")
);
--> statement-breakpoint
CREATE TABLE "tracker_tag" (
	"user_id" text NOT NULL,
	"tracker_id" text NOT NULL,
	"tag_id" text NOT NULL,
	CONSTRAINT "tracker_tag_tracker_id_tag_id_pk" PRIMARY KEY("tracker_id","tag_id")
);
--> statement-breakpoint
ALTER TABLE "tag" ADD CONSTRAINT "tag_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tracker" ADD CONSTRAINT "tracker_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tracker_tag" ADD CONSTRAINT "tracker_tag_user_id_tracker_id_tracker_user_id_id_fk" FOREIGN KEY ("user_id","tracker_id") REFERENCES "public"."tracker"("user_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tracker_tag" ADD CONSTRAINT "tracker_tag_user_id_tag_id_tag_user_id_id_fk" FOREIGN KEY ("user_id","tag_id") REFERENCES "public"."tag"("user_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "tag_owner_name_unique" ON "tag" USING btree ("user_id",lower("name"));--> statement-breakpoint
CREATE INDEX "tracker_owner_idx" ON "tracker" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "tracker_tag_owner_tag_idx" ON "tracker_tag" USING btree ("user_id","tag_id");