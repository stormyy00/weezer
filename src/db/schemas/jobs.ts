import { relations } from "drizzle-orm";
import {
	bigserial,
	boolean,
	index,
	integer,
	jsonb,
	pgTable,
	text,
	timestamp,
	uuid,
} from "drizzle-orm/pg-core";

/**
 * Scraper job tracking. weezer owns these tables (schema + migrations);
 * weezer-rest-scraper reads and writes rows but never creates tables.
 *
 * type:    instagram | highlanderlink | pipeline | retry
 * status:  queued | running | paused | succeeded | partial | failed | cancelled
 * trigger: manual | schedule
 */
export const scrapeJobs = pgTable(
	"scrape_jobs",
	{
		id: uuid("id").primaryKey().defaultRandom(),
		type: text("type").notNull(),
		status: text("status").notNull().default("queued"),
		trigger: text("trigger").notNull().default("manual"),
		requestedBy: text("requested_by"),
		params: jsonb("params").notNull().default({}),
		// Resume state, e.g. {"handles": [...], "next_index": 12} for Instagram runs
		cursor: jsonb("cursor").notNull().default({}),
		// Running totals, e.g. {"posts_fetched": 14, "events_created": 3}
		counts: jsonb("counts").notNull().default({}),
		progressCurrent: integer("progress_current").notNull().default(0),
		progressTotal: integer("progress_total").notNull().default(0),
		// Rate-limit cooldowns used so far (Instagram)
		cooldowns: integer("cooldowns").notNull().default(0),
		resumeAt: timestamp("resume_at", { withTimezone: true }),
		cancelRequested: boolean("cancel_requested").notNull().default(false),
		parentJobId: uuid("parent_job_id"),
		error: text("error"),
		createdAt: timestamp("created_at", { withTimezone: true })
			.notNull()
			.defaultNow(),
		startedAt: timestamp("started_at", { withTimezone: true }),
		finishedAt: timestamp("finished_at", { withTimezone: true }),
		updatedAt: timestamp("updated_at", { withTimezone: true })
			.notNull()
			.defaultNow(),
	},
	(t) => [
		index("scrape_jobs_status_idx").on(t.status),
		index("scrape_jobs_created_at_idx").on(t.createdAt),
	],
);

export const scrapeJobLogs = pgTable(
	"scrape_job_logs",
	{
		id: bigserial("id", { mode: "number" }).primaryKey(),
		jobId: uuid("job_id")
			.notNull()
			.references(() => scrapeJobs.id, { onDelete: "cascade" }),
		level: text("level").notNull().default("info"), // debug | info | warning | error
		message: text("message").notNull(),
		createdAt: timestamp("created_at", { withTimezone: true })
			.notNull()
			.defaultNow(),
	},
	(t) => [index("scrape_job_logs_job_id_idx").on(t.jobId)],
);

/**
 * Entities a job touched.
 * kind:   organization | raw_post | event
 * action: scraped | created | updated | skipped | rate_limited | failed
 */
export const scrapeJobItems = pgTable(
	"scrape_job_items",
	{
		id: bigserial("id", { mode: "number" }).primaryKey(),
		jobId: uuid("job_id")
			.notNull()
			.references(() => scrapeJobs.id, { onDelete: "cascade" }),
		kind: text("kind").notNull(),
		entityId: text("entity_id"),
		label: text("label"),
		action: text("action").notNull(),
		detail: text("detail"),
		createdAt: timestamp("created_at", { withTimezone: true })
			.notNull()
			.defaultNow(),
	},
	(t) => [
		index("scrape_job_items_job_id_idx").on(t.jobId),
		index("scrape_job_items_created_at_idx").on(t.createdAt),
	],
);

/**
 * In-app alerts shown in the admin notification bell.
 * kind:     job_succeeded | job_failed | job_partial | rate_limited | job_blocked
 * severity: info | warning | error
 */
export const alerts = pgTable(
	"alerts",
	{
		id: uuid("id").primaryKey().defaultRandom(),
		kind: text("kind").notNull(),
		severity: text("severity").notNull().default("info"),
		title: text("title").notNull(),
		body: text("body"),
		jobId: uuid("job_id").references(() => scrapeJobs.id, {
			onDelete: "set null",
		}),
		// Extra links, e.g. {"organization_id": "...", "handle": "..."}
		meta: jsonb("meta").notNull().default({}),
		readAt: timestamp("read_at", { withTimezone: true }),
		createdAt: timestamp("created_at", { withTimezone: true })
			.notNull()
			.defaultNow(),
	},
	(t) => [index("alerts_created_at_idx").on(t.createdAt)],
);

/** Which alert kinds show in the bell. A missing row means enabled. */
export const notificationRules = pgTable("notification_rules", {
	kind: text("kind").primaryKey(),
	inApp: boolean("in_app").notNull().default(true),
	updatedAt: timestamp("updated_at", { withTimezone: true })
		.notNull()
		.defaultNow(),
});

export const scrapeJobsRelations = relations(scrapeJobs, ({ many }) => ({
	logs: many(scrapeJobLogs),
	items: many(scrapeJobItems),
	alerts: many(alerts),
}));

export const scrapeJobLogsRelations = relations(scrapeJobLogs, ({ one }) => ({
	job: one(scrapeJobs, {
		fields: [scrapeJobLogs.jobId],
		references: [scrapeJobs.id],
	}),
}));

export const scrapeJobItemsRelations = relations(scrapeJobItems, ({ one }) => ({
	job: one(scrapeJobs, {
		fields: [scrapeJobItems.jobId],
		references: [scrapeJobs.id],
	}),
}));

export const alertsRelations = relations(alerts, ({ one }) => ({
	job: one(scrapeJobs, {
		fields: [alerts.jobId],
		references: [scrapeJobs.id],
	}),
}));

export type ScrapeJob = typeof scrapeJobs.$inferSelect;
export type ScrapeJobLog = typeof scrapeJobLogs.$inferSelect;
export type ScrapeJobItem = typeof scrapeJobItems.$inferSelect;
export type AlertRow = typeof alerts.$inferSelect;
export type NotificationRule = typeof notificationRules.$inferSelect;
