-- Scraper job tracking + in-app alerts (weezer owns the schema; the scraper only reads/writes).
-- Trimmed by hand to the new objects only: drizzle-kit also diffed older changes that were
-- already applied with db:push, so those statements are left out on purpose.
CREATE TABLE IF NOT EXISTS "alerts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"kind" text NOT NULL,
	"severity" text DEFAULT 'info' NOT NULL,
	"title" text NOT NULL,
	"body" text,
	"job_id" uuid,
	"meta" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"read_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "notification_rules" (
	"kind" text PRIMARY KEY NOT NULL,
	"in_app" boolean DEFAULT true NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "scrape_job_items" (
	"id" bigserial PRIMARY KEY NOT NULL,
	"job_id" uuid NOT NULL,
	"kind" text NOT NULL,
	"entity_id" text,
	"label" text,
	"action" text NOT NULL,
	"detail" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "scrape_job_logs" (
	"id" bigserial PRIMARY KEY NOT NULL,
	"job_id" uuid NOT NULL,
	"level" text DEFAULT 'info' NOT NULL,
	"message" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "scrape_jobs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"type" text NOT NULL,
	"status" text DEFAULT 'queued' NOT NULL,
	"trigger" text DEFAULT 'manual' NOT NULL,
	"requested_by" text,
	"params" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"cursor" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"counts" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"progress_current" integer DEFAULT 0 NOT NULL,
	"progress_total" integer DEFAULT 0 NOT NULL,
	"cooldowns" integer DEFAULT 0 NOT NULL,
	"resume_at" timestamp with time zone,
	"cancel_requested" boolean DEFAULT false NOT NULL,
	"parent_job_id" uuid,
	"error" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"started_at" timestamp with time zone,
	"finished_at" timestamp with time zone,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "raw_posts" ADD COLUMN IF NOT EXISTS "job_id" uuid;
--> statement-breakpoint
ALTER TABLE "alerts" ADD CONSTRAINT "alerts_job_id_scrape_jobs_id_fk" FOREIGN KEY ("job_id") REFERENCES "public"."scrape_jobs"("id") ON DELETE set null ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "scrape_job_items" ADD CONSTRAINT "scrape_job_items_job_id_scrape_jobs_id_fk" FOREIGN KEY ("job_id") REFERENCES "public"."scrape_jobs"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "scrape_job_logs" ADD CONSTRAINT "scrape_job_logs_job_id_scrape_jobs_id_fk" FOREIGN KEY ("job_id") REFERENCES "public"."scrape_jobs"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "alerts_created_at_idx" ON "alerts" USING btree ("created_at");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "scrape_job_items_job_id_idx" ON "scrape_job_items" USING btree ("job_id");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "scrape_job_logs_job_id_idx" ON "scrape_job_logs" USING btree ("job_id");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "scrape_jobs_status_idx" ON "scrape_jobs" USING btree ("status");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "scrape_jobs_created_at_idx" ON "scrape_jobs" USING btree ("created_at");
