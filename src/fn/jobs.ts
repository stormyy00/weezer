/**
 * Admin server functions for scraper jobs, alerts, schedule and queue.
 *
 * Reads go straight to Postgres (the scraper writes these tables). Actions
 * that need the scraper (start, cancel, rerun, schedule controls) go through
 * the FastAPI backend with a server-minted JWT (see lib/api-client.ts).
 *
 * Every function returns the same shapes the Part 1 mockups used
 * (src/data/mock/admin.ts), so the pages only swap their data source.
 */

import { createServerFn } from "@tanstack/react-start";
import {
	asc,
	desc,
	eq,
	getTableColumns,
	inArray,
	isNull,
	sql,
} from "drizzle-orm";
import { z } from "zod";
import type {
	Alert,
	AlertKind,
	AlertSeverity,
	Job,
	JobItem,
	JobItemAction,
	JobItemKind,
	JobLogLevel,
	JobProfile,
	JobStatus,
	JobType,
	JsonValue,
	RawPostStatus,
	ScheduledJob,
} from "@/data/mock/admin";
import { db } from "@/db";
import {
	alerts,
	notificationRules,
	rawPosts,
	scrapeJobItems,
	scrapeJobLogs,
	scrapeJobs,
} from "@/db/schemas";
import { apiGet, apiPost } from "@/lib/api-client";
import { authenticate } from "@/middleware/auth";

// ============================================
// Mapping DB rows -> UI shapes
// ============================================

const TYPE_TO_UI: Record<string, JobType> = {
	instagram: "instagram_scrape",
	highlanderlink: "highlanderlink_discovery",
	pipeline: "llm_pipeline",
	retry: "queue_retry",
};

const UI_TO_TYPE: Record<string, string> = Object.fromEntries(
	Object.entries(TYPE_TO_UI).map(([k, v]) => [v, k]),
);

type Counts = Record<string, number>;
// `cursor` holds a run's whole list of handles; no page shows it.
const { cursor: _cursor, ...jobColumns } = getTableColumns(scrapeJobs);
type JobRow = Omit<typeof scrapeJobs.$inferSelect, "cursor">;
type LogRow = typeof scrapeJobLogs.$inferSelect;
type ItemRow = typeof scrapeJobItems.$inferSelect;
type AlertDbRow = typeof alerts.$inferSelect;

const iso = (d: Date | null | undefined) => (d ? d.toISOString() : null);
const n = (c: Counts, k: string) => Number(c[k] ?? 0);

const currentStep = (row: JobRow): string | null => {
	if (row.status === "paused") {
		return row.resumeAt
			? `Paused by Instagram rate limit, resumes ${row.resumeAt.toLocaleTimeString("en-US", { timeZone: "America/Los_Angeles", hour: "numeric", minute: "2-digit" })}`
			: "Paused";
	}
	if (row.status === "queued") return "Waiting for the job runner";
	if (row.status !== "running") return null;
	if (row.progressTotal > 0)
		return `${row.progressCurrent} of ${row.progressTotal} done`;
	return "Running";
};

const toProfiles = (items: ItemRow[]): JobProfile[] => {
	const byLabel = new Map<string, JobProfile>();
	for (const it of items) {
		if (it.kind !== "organization") continue;
		if (!["scraped", "rate_limited", "failed"].includes(it.action)) continue;
		const label = it.label ?? it.entityId ?? "unknown";
		const posts = Number(/(\d+) posts?/.exec(it.detail ?? "")?.[1] ?? 0);
		const handle =
			/@([\w.]+)/.exec(it.detail ?? "")?.[1] ??
			(label.startsWith("@") ? label.slice(1) : "");
		byLabel.set(label, {
			handle,
			orgId: it.entityId ?? "",
			orgName: label,
			postsFetched: posts,
			eventsCreated: 0,
			status:
				it.action === "scraped"
					? "ok"
					: it.action === "rate_limited"
						? "rate_limited"
						: "error",
			durationMs: 0,
		});
	}
	return [...byLabel.values()];
};

const toJob = (
	row: JobRow,
	logs: LogRow[] = [],
	items: ItemRow[] = [],
): Job => {
	const c = (row.counts ?? {}) as Counts;
	return {
		id: row.id,
		type: TYPE_TO_UI[row.type] ?? ("llm_pipeline" as JobType),
		status: row.status as JobStatus,
		trigger: row.trigger === "schedule" ? "scheduled" : "manual",
		triggeredBy: row.requestedBy,
		createdAt: row.createdAt.toISOString(),
		startedAt: iso(row.startedAt),
		finishedAt: iso(row.finishedAt),
		params: (row.params ?? {}) as Record<string, JsonValue>,
		progress: { done: row.progressCurrent, total: row.progressTotal },
		currentStep: currentStep(row),
		counts: {
			postsFetched: n(c, "posts_fetched"),
			postsProcessed: n(c, "posts_processed"),
			eventsCreated: n(c, "events_created"),
			eventsUpdated: n(c, "orgs_updated"),
			orgsDiscovered: n(c, "orgs_created"),
			errors: n(c, "posts_failed") + n(c, "handles_failed"),
		},
		errorSummary: row.error,
		resumeAt: iso(row.resumeAt),
		cooldownsUsed: row.cooldowns,
		parentJobId: row.parentJobId,
		worker: { host: "weezer-rest-scraper", version: "", llmModel: null },
		profiles: toProfiles(items),
		logs: logs.map((l) => ({
			key: l.id,
			at: l.createdAt.toISOString(),
			level: (l.level === "warning"
				? "warn"
				: l.level === "error" || l.level === "critical"
					? "error"
					: "info") as JobLogLevel,
			message: l.message,
		})),
		items: items
			.filter((it) => it.kind !== "organization" || it.action !== "scraped")
			.map(
				(it): JobItem => ({
					key: it.id,
					kind: it.kind as JobItemKind,
					id: it.entityId ?? "",
					label: it.label ?? it.entityId ?? it.kind,
					action: it.action as JobItemAction,
					detail: it.detail ?? undefined,
				}),
			),
	};
};

const SEVERITY: Record<string, AlertSeverity> = {
	info: "info",
	warning: "warning",
	error: "error",
};

const toAlert = (row: AlertDbRow): Alert => {
	const meta = (row.meta ?? {}) as Record<string, unknown>;
	return {
		id: row.id,
		at: row.createdAt.toISOString(),
		severity:
			row.kind === "job_succeeded"
				? "success"
				: (SEVERITY[row.severity] ?? "info"),
		kind: row.kind as AlertKind,
		title: row.title,
		message: row.body ?? "",
		read: row.readAt !== null,
		channels: ["in_app"],
		links: {
			jobId: row.jobId ?? undefined,
			orgId: (meta.organization_id as string | undefined) ?? undefined,
		},
	};
};

// ============================================
// Jobs
// ============================================

export const getAdminJobs = createServerFn()
	.middleware([authenticate])
	.inputValidator(z.object({ limit: z.number().int().max(500).optional() }))
	.handler(async ({ data }): Promise<Job[]> => {
		const rows = await db
			.select(jobColumns)
			.from(scrapeJobs)
			.orderBy(desc(scrapeJobs.createdAt))
			.limit(data.limit ?? 200);
		return rows.map((r) => toJob(r));
	});

export const getAdminJob = createServerFn()
	.middleware([authenticate])
	.inputValidator(z.object({ id: z.string().uuid() }))
	.handler(async ({ data }): Promise<{ job: Job; alerts: Alert[] } | null> => {
		const [row] = await db
			.select(jobColumns)
			.from(scrapeJobs)
			.where(eq(scrapeJobs.id, data.id));
		if (!row) return null;
		const [logs, items, jobAlerts] = await Promise.all([
			db
				.select()
				.from(scrapeJobLogs)
				.where(eq(scrapeJobLogs.jobId, data.id))
				.orderBy(asc(scrapeJobLogs.id))
				.limit(2000),
			db
				.select()
				.from(scrapeJobItems)
				.where(eq(scrapeJobItems.jobId, data.id))
				.orderBy(asc(scrapeJobItems.id))
				.limit(2000),
			db
				.select()
				.from(alerts)
				.where(eq(alerts.jobId, data.id))
				.orderBy(desc(alerts.createdAt)),
		]);
		return { job: toJob(row, logs, items), alerts: jobAlerts.map(toAlert) };
	});

const launchSchema = z.object({
	type: z.enum(["instagram", "highlanderlink", "pipeline", "retry"]),
	params: z.record(z.string(), z.any()).default({}),
});
export type LaunchJobInput = z.infer<typeof launchSchema>;

export const launchJob = createServerFn({ method: "POST" })
	.middleware([authenticate])
	.inputValidator(launchSchema)
	.handler(async ({ data }): Promise<{ id: string }> => {
		const job = await apiPost<{ id: string }>("/api/jobs", data);
		return { id: job.id };
	});

export const cancelJob = createServerFn({ method: "POST" })
	.middleware([authenticate])
	.inputValidator(z.object({ id: z.string().uuid() }))
	.handler(async ({ data }) => {
		await apiPost(`/api/jobs/${data.id}/cancel`);
		return { ok: true };
	});

export const rerunJob = createServerFn({ method: "POST" })
	.middleware([authenticate])
	.inputValidator(z.object({ id: z.string().uuid() }))
	.handler(async ({ data }): Promise<{ id: string }> => {
		const job = await apiPost<{ id: string }>(`/api/jobs/${data.id}/rerun`);
		return { id: job.id };
	});

// ============================================
// Schedule
// ============================================

type SchedulerResponse = {
	running: boolean;
	jobs: {
		id: string;
		name: string;
		job_type: string;
		interval: string | null;
		paused: boolean;
		next_run_time: string | null;
	}[];
};

export const getSchedule = createServerFn()
	.middleware([authenticate])
	.handler(
		async (): Promise<{ schedule: ScheduledJob[]; error: string | null }> => {
			let res: SchedulerResponse;
			try {
				res = await apiGet<SchedulerResponse>("/api/scheduler");
			} catch (e) {
				return {
					schedule: [],
					error: e instanceof Error ? e.message : "Scraper unreachable",
				};
			}
			// Latest scheduled run of each type, in one query
			const lastRuns = new Map(
				(
					await db
						.selectDistinctOn([scrapeJobs.type], {
							type: scrapeJobs.type,
							createdAt: scrapeJobs.createdAt,
							status: scrapeJobs.status,
						})
						.from(scrapeJobs)
						.where(eq(scrapeJobs.trigger, "schedule"))
						.orderBy(scrapeJobs.type, desc(scrapeJobs.createdAt))
				).map((r) => [r.type, r]),
			);
			const schedule = res.jobs.map((s): ScheduledJob => {
				const last = lastRuns.get(s.job_type);
				return {
					id: s.id,
					name: s.name,
					type: TYPE_TO_UI[s.job_type] ?? "llm_pipeline",
					interval: s.interval ?? "",
					nextRunAt: s.next_run_time,
					lastRunAt: iso(last?.createdAt),
					lastStatus: (last?.status as JobStatus) ?? null,
					paused: s.paused,
				};
			});
			return { schedule, error: null };
		},
	);

export const scheduleAction = createServerFn({ method: "POST" })
	.middleware([authenticate])
	.inputValidator(
		z.object({
			id: z.string().regex(/^[a-z_]+$/),
			action: z.enum(["run-now", "pause", "resume"]),
		}),
	)
	.handler(async ({ data }) => {
		await apiPost(`/api/scheduler/${data.id}/${data.action}`);
		return { ok: true };
	});

// ============================================
// Alerts
// ============================================

export const getAdminAlerts = createServerFn()
	.middleware([authenticate])
	.inputValidator(z.object({ limit: z.number().int().max(500).optional() }))
	.handler(async ({ data }): Promise<Alert[]> => {
		const rows = await db
			.select()
			.from(alerts)
			.orderBy(desc(alerts.createdAt))
			.limit(data.limit ?? 200);
		return rows.map(toAlert);
	});

export const markAlertsRead = createServerFn({ method: "POST" })
	.middleware([authenticate])
	.inputValidator(
		z.object({
			ids: z.array(z.string().uuid()).optional(),
			read: z.boolean().default(true),
		}),
	)
	.handler(async ({ data }) => {
		const readAt = data.read ? new Date() : null;
		if (data.ids && data.ids.length > 0) {
			await db
				.update(alerts)
				.set({ readAt })
				.where(inArray(alerts.id, data.ids));
		} else if (data.read) {
			await db.update(alerts).set({ readAt }).where(isNull(alerts.readAt));
		}
		return { ok: true };
	});

export type AlertRuleRow = { kind: string; inApp: boolean };

export const getNotificationRules = createServerFn()
	.middleware([authenticate])
	.handler(async (): Promise<AlertRuleRow[]> => {
		const rows = await db.select().from(notificationRules);
		return rows.map((r) => ({ kind: r.kind, inApp: r.inApp }));
	});

export const setNotificationRule = createServerFn({ method: "POST" })
	.middleware([authenticate])
	.inputValidator(z.object({ kind: z.string().min(1), inApp: z.boolean() }))
	.handler(async ({ data }) => {
		await db
			.insert(notificationRules)
			.values({ kind: data.kind, inApp: data.inApp })
			.onConflictDoUpdate({
				target: notificationRules.kind,
				set: { inApp: data.inApp, updatedAt: new Date() },
			});
		return { ok: true };
	});

// ============================================
// Queue
// ============================================

export type QueueStats = Record<RawPostStatus, number> & {
	oldestPendingAt: string | null;
	avgProcessingSec: number;
};

export const getQueueStats = createServerFn()
	.middleware([authenticate])
	.handler(async (): Promise<QueueStats> => {
		const [rows, [extra]] = await Promise.all([
			db
				.select({
					status: rawPosts.status,
					count: sql<number>`count(*)::int`,
				})
				.from(rawPosts)
				.groupBy(rawPosts.status),
			db
				.select({
					oldestPendingAt: sql<Date | null>`min(${rawPosts.createdAt}) filter (where ${rawPosts.status} = 'pending')`,
					avgProcessingSec: sql<
						number | null
					>`avg(extract(epoch from ${rawPosts.processing_completed_at} - ${rawPosts.processing_started_at})) filter (where ${rawPosts.status} = 'completed' and ${rawPosts.processing_completed_at} > now() - interval '7 days')`,
				})
				.from(rawPosts),
		]);
		const stats: QueueStats = {
			pending: 0,
			processing: 0,
			completed: 0,
			failed: 0,
			rate_limited: 0,
			oldestPendingAt: extra?.oldestPendingAt
				? new Date(extra.oldestPendingAt).toISOString()
				: null,
			avgProcessingSec: Number(extra?.avgProcessingSec ?? 0),
		};
		for (const r of rows) {
			const key = (r.status ?? "pending") as RawPostStatus;
			if (key in stats) stats[key] = Number(r.count);
		}
		return stats;
	});

/** For pages that still speak the UI type names (e.g. old links). */
export const uiTypeToScraperType = (t: string) => UI_TO_TYPE[t] ?? t;

// ============================================
// Home page extras
// ============================================

export type TopProfile = {
	orgId: string;
	orgName: string;
	handle: string;
	scrapes: number;
	posts: number;
	events: number;
};

/** Orgs scraped most often by jobs in the last `days` days. */
export const getTopProfiles = createServerFn()
	.middleware([authenticate])
	.inputValidator(z.object({ days: z.number().int().max(90).default(14) }))
	.handler(async ({ data }): Promise<TopProfile[]> => {
		const rows = await db.execute(sql`
			select o.id as "orgId", o.name as "orgName", o.instagram_handle as handle,
				count(*)::int as scrapes, o.total_posts as posts, o.total_events as events
			from scrape_job_items i
			join organizations o on o.id::text = i.entity_id
			where i.kind = 'organization' and i.action = 'scraped'
				and i.created_at > now() - make_interval(days => ${data.days})
			group by o.id
			order by scrapes desc, o.total_events desc
			limit 8
		`);
		return [...rows] as unknown as TopProfile[];
	});

export type ProblemPost = {
	id: string;
	handle: string;
	status: string;
	errorMessage: string | null;
	postUrl: string;
};

export const getProblemPosts = createServerFn()
	.middleware([authenticate])
	.handler(async (): Promise<ProblemPost[]> => {
		const rows = await db
			.select({
				id: rawPosts.id,
				handle: rawPosts.handle,
				status: rawPosts.status,
				errorMessage: rawPosts.error_message,
				postUrl: rawPosts.postUrl,
			})
			.from(rawPosts)
			.where(inArray(rawPosts.status, ["failed", "rate_limited"]))
			.orderBy(desc(rawPosts.updatedAt))
			.limit(6);
		return rows.map((r) => ({
			...r,
			handle: Array.isArray(r.handle)
				? String(r.handle[0] ?? "")
				: String(r.handle),
			status: r.status ?? "failed",
		}));
	});

// ============================================
// Queue: stuck posts
// ============================================

export type StuckPost = {
	id: string;
	handle: string;
	status: RawPostStatus;
	attempts: number;
	errorMessage: string | null;
	retryAfter: string | null;
	postUrl: string;
};

export const getStuckPosts = createServerFn()
	.middleware([authenticate])
	.handler(async (): Promise<StuckPost[]> => {
		const rows = await db
			.select({
				id: rawPosts.id,
				handle: rawPosts.handle,
				status: rawPosts.status,
				attempts: rawPosts.attempts,
				errorMessage: rawPosts.error_message,
				retryAfter: rawPosts.retry_after,
				postUrl: rawPosts.postUrl,
			})
			.from(rawPosts)
			.where(inArray(rawPosts.status, ["failed", "rate_limited"]))
			.orderBy(desc(rawPosts.updatedAt))
			.limit(100);
		return rows.map((r) => ({
			id: r.id,
			handle: Array.isArray(r.handle)
				? String(r.handle[0] ?? "")
				: String(r.handle),
			status: (r.status ?? "failed") as RawPostStatus,
			attempts: r.attempts ?? 0,
			errorMessage: r.errorMessage,
			retryAfter: iso(r.retryAfter),
			postUrl: r.postUrl,
		}));
	});

/** Put one post back to pending (scraper: POST /api/queue/reset/{id}). */
export const resetPost = createServerFn({ method: "POST" })
	.middleware([authenticate])
	.inputValidator(z.object({ id: z.string().uuid() }))
	.handler(async ({ data }) => {
		await apiPost(`/api/queue/reset/${data.id}`);
		return { ok: true };
	});
