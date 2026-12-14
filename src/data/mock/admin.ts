/**
 * Mock data for the admin panel (Part 1: UI mockups).
 *
 * Every type here is shaped like the API we expect to build in Part 2
 * (scraper job table + job/alert endpoints). When the real endpoints exist,
 * replace the exports in this file with server functions that return the
 * same shapes and the pages should not need to change.
 *
 * All timestamps are fixed relative to MOCK_NOW so SSR and the client render
 * the same output.
 */

export const MOCK_NOW = new Date("2026-12-11T04:00:00.000Z"); // Dec 10, 8:00 PM PT

const minsAgo = (m: number) =>
	new Date(MOCK_NOW.getTime() - m * 60_000).toISOString();
const hoursAgo = (h: number) => minsAgo(h * 60);
const daysAgo = (d: number) => minsAgo(d * 24 * 60);

// ============================================
// Jobs
// ============================================

export type JobType =
	| "instagram_scrape"
	| "highlanderlink_discovery"
	| "llm_pipeline"
	| "queue_retry"
	| "geocode_backfill";

export type JobStatus =
	| "queued"
	| "running"
	| "paused"
	| "succeeded"
	| "partial"
	| "failed"
	| "cancelled";

export type JobTrigger = "scheduled" | "manual";

export type JobLogLevel = "info" | "warn" | "error";

export type JobLog = {
	/** Stable row id when the log comes from the database. */
	key?: number;
	at: string;
	level: JobLogLevel;
	message: string;
};

export type JobItemKind = "event" | "raw_post" | "organization";
export type JobItemAction =
	| "created"
	| "updated"
	| "scraped"
	| "skipped"
	| "rate_limited"
	| "failed";

export type JobItem = {
	/** Stable row id when the item comes from the database. */
	key?: number;
	kind: JobItemKind;
	id: string;
	label: string;
	action: JobItemAction;
	detail?: string;
};

export type JobProfile = {
	handle: string;
	orgId: string;
	orgName: string;
	postsFetched: number;
	eventsCreated: number;
	status: "ok" | "rate_limited" | "error" | "skipped";
	durationMs: number;
};

export type JsonValue =
	| string
	| number
	| boolean
	| null
	| JsonValue[]
	| { [key: string]: JsonValue };

export type Job = {
	id: string;
	type: JobType;
	status: JobStatus;
	trigger: JobTrigger;
	triggeredBy: string | null; // admin email/name for manual runs
	createdAt: string;
	startedAt: string | null;
	finishedAt: string | null;
	params: Record<string, JsonValue>;
	progress: { done: number; total: number };
	currentStep: string | null;
	counts: {
		postsFetched: number;
		postsProcessed: number;
		eventsCreated: number;
		eventsUpdated: number;
		orgsDiscovered: number;
		errors: number;
	};
	errorSummary: string | null;
	/** Paused jobs (Instagram rate limit) resume on their own at this time */
	resumeAt?: string | null;
	cooldownsUsed?: number;
	parentJobId?: string | null;
	worker: { host: string; version: string; llmModel: string | null };
	profiles: JobProfile[];
	logs: JobLog[];
	items: JobItem[];
};

export const JOB_TYPE_LABELS: Record<JobType, string> = {
	instagram_scrape: "Instagram scrape",
	highlanderlink_discovery: "HighlanderLink discovery",
	llm_pipeline: "LLM pipeline",
	queue_retry: "Queue retry",
	geocode_backfill: "Geocode backfill",
};

const emptyCounts = {
	postsFetched: 0,
	postsProcessed: 0,
	eventsCreated: 0,
	eventsUpdated: 0,
	orgsDiscovered: 0,
	errors: 0,
};

const worker = {
	host: "weezer-worker-1",
	version: "0.1.0",
	llmModel: "google/gemini-2.5-flash",
};

export const MOCK_JOBS: Job[] = [
	{
		id: "job_0192",
		type: "instagram_scrape",
		status: "running",
		trigger: "manual",
		triggeredBy: "Jonathan",
		createdAt: minsAgo(6),
		startedAt: minsAgo(6),
		finishedAt: null,
		params: {
			handles: ["ucrasa", "ucr_acm", "ucrswe"],
			maxPostsPerHandle: 3,
			daysBack: 7,
			runPipelineAfter: true,
		},
		progress: { done: 2, total: 3 },
		currentStep: "Fetching posts from @ucrswe",
		counts: {
			...emptyCounts,
			postsFetched: 5,
			postsProcessed: 3,
			eventsCreated: 2,
		},
		errorSummary: null,
		worker,
		profiles: [
			{
				handle: "ucrasa",
				orgId: "org_asa",
				orgName: "Asian Student Association",
				postsFetched: 3,
				eventsCreated: 1,
				status: "ok",
				durationMs: 41_200,
			},
			{
				handle: "ucr_acm",
				orgId: "org_acm",
				orgName: "ACM at UCR",
				postsFetched: 2,
				eventsCreated: 1,
				status: "ok",
				durationMs: 33_900,
			},
		],
		logs: [
			{
				at: minsAgo(6),
				level: "info",
				message: "Job started (manual, 3 handles)",
			},
			{ at: minsAgo(5), level: "info", message: "@ucrasa: fetched 3 posts" },
			{
				at: minsAgo(4),
				level: "info",
				message: "@ucrasa: OCR done on 5 images, 1 event extracted",
			},
			{ at: minsAgo(3), level: "info", message: "@ucr_acm: fetched 2 posts" },
			{
				at: minsAgo(2),
				level: "info",
				message: "@ucr_acm: 1 event extracted (confidence 0.91)",
			},
			{ at: minsAgo(1), level: "info", message: "@ucrswe: fetching posts…" },
		],
		items: [
			{
				kind: "event",
				id: "evt_1001",
				label: "Winter Night Market",
				action: "created",
				detail: "Dec 12, 6:00 PM · HUB Plaza",
			},
			{
				kind: "event",
				id: "evt_1002",
				label: "Hack Night: Intro to Rust",
				action: "created",
				detail: "Dec 15, 7:00 PM · WCH 205",
			},
			{
				kind: "raw_post",
				id: "rp_5001",
				label: "@ucrasa · post C9xk2",
				action: "created",
			},
			{
				kind: "raw_post",
				id: "rp_5002",
				label: "@ucrasa · post C9xa7",
				action: "skipped",
				detail: "Not an event",
			},
			{
				kind: "raw_post",
				id: "rp_5003",
				label: "@ucr_acm · post C9q1L",
				action: "created",
			},
		],
	},
	{
		id: "job_0191",
		type: "llm_pipeline",
		status: "succeeded",
		trigger: "scheduled",
		triggeredBy: null,
		createdAt: hoursAgo(3),
		startedAt: hoursAgo(3),
		finishedAt: minsAgo(3 * 60 - 14),
		params: { batchSize: 25, skipIngestion: true },
		progress: { done: 25, total: 25 },
		currentStep: null,
		counts: {
			...emptyCounts,
			postsProcessed: 25,
			eventsCreated: 9,
			eventsUpdated: 2,
		},
		errorSummary: null,
		worker,
		profiles: [],
		logs: [
			{
				at: hoursAgo(3),
				level: "info",
				message: "Processing 25 pending raw posts",
			},
			{
				at: minsAgo(3 * 60 - 6),
				level: "info",
				message: "Batch OCR complete (61 images)",
			},
			{
				at: minsAgo(3 * 60 - 12),
				level: "warn",
				message: "2 events merged as duplicates",
			},
			{
				at: minsAgo(3 * 60 - 14),
				level: "info",
				message: "Done: 9 created, 2 updated, 14 not events",
			},
		],
		items: [
			{
				kind: "event",
				id: "evt_0990",
				label: "Finals Destress Puppy Room",
				action: "created",
				detail: "Dec 11, 12:00 PM · Rivera Library",
			},
			{
				kind: "event",
				id: "evt_0991",
				label: "Holiday Potluck",
				action: "created",
				detail: "Dec 13, 5:00 PM · Glen Mor",
			},
			{
				kind: "event",
				id: "evt_0975",
				label: "Career Fair Prep Workshop",
				action: "updated",
				detail: "End time added",
			},
			{
				kind: "raw_post",
				id: "rp_4980",
				label: "@ucrdancemarathon · post C9mN0",
				action: "skipped",
				detail: "Not an event",
			},
		],
	},
	{
		id: "job_0190",
		type: "instagram_scrape",
		status: "partial",
		trigger: "scheduled",
		triggeredBy: null,
		createdAt: hoursAgo(9),
		startedAt: hoursAgo(9),
		finishedAt: minsAgo(9 * 60 - 48),
		params: {
			handles: "all approved (212)",
			maxPostsPerHandle: 3,
			daysBack: 7,
			runPipelineAfter: false,
		},
		progress: { done: 212, total: 212 },
		currentStep: null,
		counts: { ...emptyCounts, postsFetched: 138, errors: 7 },
		errorSummary:
			"7 profiles rate limited by Instagram (429). They were re-queued for retry.",
		worker,
		profiles: [
			{
				handle: "ucrhighlanders",
				orgId: "org_asucr",
				orgName: "ASUCR",
				postsFetched: 3,
				eventsCreated: 0,
				status: "ok",
				durationMs: 12_400,
			},
			{
				handle: "ucrsac",
				orgId: "org_sac",
				orgName: "Student Alumni Connection",
				postsFetched: 3,
				eventsCreated: 0,
				status: "ok",
				durationMs: 10_100,
			},
			{
				handle: "ucr_pilipino",
				orgId: "org_kaba",
				orgName: "KABABAYAN",
				postsFetched: 0,
				eventsCreated: 0,
				status: "rate_limited",
				durationMs: 2_000,
			},
			{
				handle: "ucrfilmclub",
				orgId: "org_film",
				orgName: "Film Club",
				postsFetched: 0,
				eventsCreated: 0,
				status: "rate_limited",
				durationMs: 1_800,
			},
			{
				handle: "ucr.esports",
				orgId: "org_esports",
				orgName: "Esports at UCR",
				postsFetched: 0,
				eventsCreated: 0,
				status: "error",
				durationMs: 900,
			},
		],
		logs: [
			{
				at: hoursAgo(9),
				level: "info",
				message: "Scheduled scrape of 212 approved profiles",
			},
			{
				at: minsAgo(9 * 60 - 20),
				level: "warn",
				message: "@ucr_pilipino: 429 Too Many Requests, backing off 60s",
			},
			{
				at: minsAgo(9 * 60 - 22),
				level: "warn",
				message: "@ucrfilmclub: 429 Too Many Requests",
			},
			{
				at: minsAgo(9 * 60 - 30),
				level: "error",
				message: "@ucr.esports: ProfileNotExistsException",
			},
			{
				at: minsAgo(9 * 60 - 48),
				level: "info",
				message: "Done: 138 posts fetched, 7 profiles failed",
			},
		],
		items: [
			{
				kind: "raw_post",
				id: "rp_4950",
				label: "@ucrhighlanders · post C9lQ2",
				action: "created",
			},
			{
				kind: "organization",
				id: "org_esports",
				label: "Esports at UCR",
				action: "failed",
				detail: "Instagram handle no longer exists",
			},
		],
	},
	{
		id: "job_0189",
		type: "highlanderlink_discovery",
		status: "failed",
		trigger: "manual",
		triggeredBy: "Jonathan",
		createdAt: daysAgo(1),
		startedAt: daysAgo(1),
		finishedAt: minsAgo(24 * 60 - 3),
		params: {
			rescrapeMissing: ["instagram"],
			fields: ["instagram", "logo", "bio"],
		},
		progress: { done: 40, total: 480 },
		currentStep: null,
		counts: { ...emptyCounts, orgsDiscovered: 0, errors: 1 },
		errorSummary:
			"TimeoutError: page.goto https://highlanderlink.ucr.edu/organizations exceeded 30000ms",
		worker,
		profiles: [],
		logs: [
			{
				at: daysAgo(1),
				level: "info",
				message: "Discovery started (rescrape missing: instagram)",
			},
			{
				at: minsAgo(24 * 60 - 2),
				level: "info",
				message: "Loaded 40 / 480 organization cards",
			},
			{
				at: minsAgo(24 * 60 - 3),
				level: "error",
				message: "TimeoutError: page.goto exceeded 30000ms",
			},
		],
		items: [],
	},
	{
		id: "job_0188",
		type: "highlanderlink_discovery",
		status: "succeeded",
		trigger: "scheduled",
		triggeredBy: null,
		createdAt: daysAgo(3),
		startedAt: daysAgo(3),
		finishedAt: minsAgo(3 * 24 * 60 - 11),
		params: { rescrapeMissing: [], fields: ["all"] },
		progress: { done: 480, total: 480 },
		currentStep: null,
		counts: { ...emptyCounts, orgsDiscovered: 4 },
		errorSummary: null,
		worker,
		profiles: [],
		logs: [
			{ at: daysAgo(3), level: "info", message: "Weekly discovery started" },
			{
				at: minsAgo(3 * 24 * 60 - 11),
				level: "info",
				message: "Done: 480 scraped, 4 new orgs (3 with Instagram)",
			},
		],
		items: [
			{
				kind: "organization",
				id: "org_new1",
				label: "Quantum Computing Club",
				action: "created",
				detail: "Pending approval",
			},
			{
				kind: "organization",
				id: "org_new2",
				label: "Bouldering Club",
				action: "created",
				detail: "Pending approval",
			},
			{
				kind: "organization",
				id: "org_new3",
				label: "Korean Student Association",
				action: "created",
				detail: "Pending approval",
			},
			{
				kind: "organization",
				id: "org_new4",
				label: "Pre-Dental Society",
				action: "created",
				detail: "No Instagram found",
			},
		],
	},
	{
		id: "job_0187",
		type: "queue_retry",
		status: "cancelled",
		trigger: "manual",
		triggeredBy: "Jonathan",
		createdAt: daysAgo(4),
		startedAt: daysAgo(4),
		finishedAt: minsAgo(4 * 24 * 60 - 1),
		params: { statuses: ["failed", "rate_limited"], maxAttempts: 3 },
		progress: { done: 3, total: 18 },
		currentStep: null,
		counts: { ...emptyCounts, postsProcessed: 3, eventsCreated: 1 },
		errorSummary: "Cancelled by Jonathan",
		worker,
		profiles: [],
		logs: [
			{ at: daysAgo(4), level: "info", message: "Retrying 18 posts" },
			{
				at: minsAgo(4 * 24 * 60 - 1),
				level: "warn",
				message: "Cancel requested, stopping after current post",
			},
		],
		items: [],
	},
	{
		id: "job_0186",
		type: "geocode_backfill",
		status: "succeeded",
		trigger: "manual",
		triggeredBy: "Jonathan",
		createdAt: daysAgo(5),
		startedAt: daysAgo(5),
		finishedAt: minsAgo(5 * 24 * 60 - 2),
		params: { scope: "upcoming" },
		progress: { done: 64, total: 64 },
		currentStep: null,
		counts: { ...emptyCounts, eventsUpdated: 51 },
		errorSummary: null,
		worker: { ...worker, llmModel: null },
		profiles: [],
		logs: [
			{
				at: daysAgo(5),
				level: "info",
				message: "Geocoding 64 upcoming events",
			},
			{
				at: minsAgo(5 * 24 * 60 - 2),
				level: "info",
				message: "51 mapped, 13 unmapped locations",
			},
		],
		items: [],
	},
];

export const getMockJob = (id: string) => MOCK_JOBS.find((j) => j.id === id);

// ============================================
// Scheduler
// ============================================

export type ScheduledJob = {
	id: string;
	name: string;
	type: JobType;
	interval: string;
	nextRunAt: string | null;
	lastRunAt: string | null;
	lastStatus: JobStatus | null;
	paused: boolean;
};

export const MOCK_SCHEDULE: ScheduledJob[] = [
	{
		id: "agent_pipeline",
		name: "Instagram scrape + LLM pipeline",
		type: "instagram_scrape",
		interval: "Every 24 hours",
		nextRunAt: minsAgo(-15 * 60),
		lastRunAt: hoursAgo(9),
		lastStatus: "partial",
		paused: false,
	},
	{
		id: "org_discovery",
		name: "HighlanderLink discovery",
		type: "highlanderlink_discovery",
		interval: "Every 7 days",
		nextRunAt: minsAgo(-4 * 24 * 60),
		lastRunAt: daysAgo(3),
		lastStatus: "succeeded",
		paused: false,
	},
	{
		id: "queue_retry",
		name: "Retry failed / rate-limited posts",
		type: "queue_retry",
		interval: "Every 6 hours",
		nextRunAt: null,
		lastRunAt: daysAgo(4),
		lastStatus: "cancelled",
		paused: true,
	},
];

// ============================================
// Alerts / notifications
// ============================================

export type AlertSeverity = "info" | "success" | "warning" | "error";
export type AlertKind =
	| "job_succeeded"
	| "job_failed"
	| "job_partial"
	| "rate_limited"
	| "job_blocked"
	| "orgs_pending"
	| "feedback_received"
	| "low_confidence";
export type AlertChannel = "in_app" | "discord" | "email";

export type Alert = {
	id: string;
	at: string;
	severity: AlertSeverity;
	kind: AlertKind;
	title: string;
	message: string;
	read: boolean;
	channels: AlertChannel[];
	links: {
		jobId?: string;
		orgId?: string;
		eventId?: string;
		rawPostId?: string;
		feedbackId?: string;
	};
};

export const ALERT_KIND_LABELS: Record<AlertKind, string> = {
	job_succeeded: "Job succeeded",
	job_failed: "Job failed",
	job_partial: "Job partially failed",
	rate_limited: "Rate limited",
	job_blocked: "Blocked by rate limit",
	orgs_pending: "Orgs pending approval",
	feedback_received: "New message",
	low_confidence: "Low-confidence event",
};

export const MOCK_ALERTS: Alert[] = [
	{
		id: "al_301",
		at: minsAgo(2),
		severity: "warning",
		kind: "low_confidence",
		title: "Low-confidence event extracted",
		message:
			'"Hack Night: Intro to Rust" has start time confidence 0.54. Review before it goes live.',
		read: false,
		channels: ["in_app"],
		links: { jobId: "job_0192", eventId: "evt_1002" },
	},
	{
		id: "al_300",
		at: minsAgo(3 * 60 - 14),
		severity: "success",
		kind: "job_succeeded",
		title: "LLM pipeline finished",
		message: "25 posts processed, 9 events created, 2 updated.",
		read: false,
		channels: ["in_app", "discord"],
		links: { jobId: "job_0191" },
	},
	{
		id: "al_299",
		at: minsAgo(9 * 60 - 48),
		severity: "warning",
		kind: "job_partial",
		title: "Instagram scrape finished with errors",
		message: "7 of 212 profiles failed (rate limited or missing).",
		read: false,
		channels: ["in_app", "discord", "email"],
		links: { jobId: "job_0190" },
	},
	{
		id: "al_298",
		at: minsAgo(9 * 60 - 20),
		severity: "warning",
		kind: "rate_limited",
		title: "Instagram rate limit hit",
		message: "@ucr_pilipino returned 429. Backing off 60s.",
		read: true,
		channels: ["in_app"],
		links: { jobId: "job_0190", orgId: "org_kaba" },
	},
	{
		id: "al_297",
		at: hoursAgo(14),
		severity: "info",
		kind: "feedback_received",
		title: "New message: Organization Contact",
		message: "Bouldering Club asked to be added to the site.",
		read: true,
		channels: ["in_app", "email"],
		links: { feedbackId: "fb_77" },
	},
	{
		id: "al_296",
		at: minsAgo(24 * 60 - 3),
		severity: "error",
		kind: "job_failed",
		title: "HighlanderLink discovery failed",
		message: "TimeoutError: page.goto exceeded 30000ms after 40 / 480 orgs.",
		read: true,
		channels: ["in_app", "discord", "email"],
		links: { jobId: "job_0189" },
	},
	{
		id: "al_295",
		at: minsAgo(3 * 24 * 60 - 11),
		severity: "info",
		kind: "orgs_pending",
		title: "4 new organizations need approval",
		message: "Discovered by the weekly HighlanderLink run.",
		read: true,
		channels: ["in_app", "discord"],
		links: { jobId: "job_0188" },
	},
	{
		id: "al_294",
		at: minsAgo(5 * 24 * 60 - 2),
		severity: "success",
		kind: "job_succeeded",
		title: "Geocode backfill finished",
		message: "51 events mapped, 13 locations unmapped.",
		read: true,
		channels: ["in_app"],
		links: { jobId: "job_0186" },
	},
];

export const MOCK_NOTIFICATION_RULES: {
	kind: AlertKind;
	channels: AlertChannel[];
	enabled: boolean;
}[] = [
	{
		kind: "job_failed",
		channels: ["in_app", "discord", "email"],
		enabled: true,
	},
	{ kind: "job_partial", channels: ["in_app", "discord"], enabled: true },
	{ kind: "job_succeeded", channels: ["in_app"], enabled: true },
	{ kind: "rate_limited", channels: ["in_app"], enabled: true },
	{ kind: "job_blocked", channels: ["in_app"], enabled: true },
	{ kind: "orgs_pending", channels: ["in_app", "discord"], enabled: true },
	{ kind: "feedback_received", channels: ["in_app", "email"], enabled: true },
	{ kind: "low_confidence", channels: ["in_app"], enabled: false },
];

// ============================================
// Queue
// ============================================

export type RawPostStatus =
	| "pending"
	| "processing"
	| "completed"
	| "failed"
	| "rate_limited";

export const MOCK_QUEUE_STATS: Record<RawPostStatus, number> & {
	oldestPendingAt: string | null;
	avgProcessingSec: number;
} = {
	pending: 14,
	processing: 3,
	completed: 2_481,
	failed: 9,
	rate_limited: 5,
	oldestPendingAt: hoursAgo(5),
	avgProcessingSec: 8.4,
};

// ============================================
// Raw posts
// ============================================

export type MockRawPost = {
	id: string;
	handle: string;
	orgId: string;
	orgName: string;
	caption: string;
	postUrl: string;
	postedAt: string;
	createdAt: string;
	status: RawPostStatus;
	isEvent: boolean | null;
	attempts: number;
	errorMessage: string | null;
	retryAfter: string | null;
	evidence: string | null;
	mediaCount: number;
	eventIds: { id: string; title: string }[];
	jobId: string | null;
};

export const MOCK_RAW_POSTS: MockRawPost[] = [
	{
		id: "rp_5001",
		handle: "ucrasa",
		orgId: "org_asa",
		orgName: "Asian Student Association",
		caption:
			"🏮 WINTER NIGHT MARKET 🏮 Join us Friday 12/12 from 6-9PM at the HUB Plaza for food, games, and performances! Free entry for all students.",
		postUrl: "https://instagram.com/p/C9xk2",
		postedAt: hoursAgo(20),
		createdAt: minsAgo(5),
		status: "completed",
		isEvent: true,
		attempts: 1,
		errorMessage: null,
		retryAfter: null,
		evidence: "Caption names date 12/12, time 6-9PM, location HUB Plaza.",
		mediaCount: 2,
		eventIds: [{ id: "evt_1001", title: "Winter Night Market" }],
		jobId: "job_0192",
	},
	{
		id: "rp_5002",
		handle: "ucrasa",
		orgId: "org_asa",
		orgName: "Asian Student Association",
		caption: "Congrats to our new board members for 2027! 🎉",
		postUrl: "https://instagram.com/p/C9xa7",
		postedAt: daysAgo(2),
		createdAt: minsAgo(5),
		status: "completed",
		isEvent: false,
		attempts: 1,
		errorMessage: null,
		retryAfter: null,
		evidence: "Announcement with no date, time, or location.",
		mediaCount: 4,
		eventIds: [],
		jobId: "job_0192",
	},
	{
		id: "rp_5003",
		handle: "ucr_acm",
		orgId: "org_acm",
		orgName: "ACM at UCR",
		caption:
			"Hack Night is back! Learn Rust basics with us. WCH 205, Monday 7pm. Bring a laptop.",
		postUrl: "https://instagram.com/p/C9q1L",
		postedAt: hoursAgo(30),
		createdAt: minsAgo(3),
		status: "processing",
		isEvent: null,
		attempts: 1,
		errorMessage: null,
		retryAfter: null,
		evidence: null,
		mediaCount: 1,
		eventIds: [],
		jobId: "job_0192",
	},
	{
		id: "rp_4990",
		handle: "ucr_pilipino",
		orgId: "org_kaba",
		orgName: "KABABAYAN",
		caption: "PCN auditions next week!! Check the flyer for times ✨",
		postUrl: "https://instagram.com/p/C9pP3",
		postedAt: daysAgo(1),
		createdAt: hoursAgo(9),
		status: "rate_limited",
		isEvent: null,
		attempts: 2,
		errorMessage: "429 Too Many Requests (image download)",
		retryAfter: minsAgo(-40),
		evidence: null,
		mediaCount: 3,
		eventIds: [],
		jobId: "job_0190",
	},
	{
		id: "rp_4985",
		handle: "ucrfilmclub",
		orgId: "org_film",
		orgName: "Film Club",
		caption: "Screening night 🎬 details in flyer",
		postUrl: "https://instagram.com/p/C9oO1",
		postedAt: daysAgo(2),
		createdAt: hoursAgo(9),
		status: "failed",
		isEvent: null,
		attempts: 3,
		errorMessage:
			"LLM returned invalid JSON: Expecting ',' delimiter: line 4 column 18",
		retryAfter: null,
		evidence: null,
		mediaCount: 1,
		eventIds: [],
		jobId: "job_0190",
	},
	{
		id: "rp_4980",
		handle: "ucrdancemarathon",
		orgId: "org_dm",
		orgName: "Dance Marathon",
		caption: "Thank you to everyone who came out last weekend! 💙💛",
		postUrl: "https://instagram.com/p/C9mN0",
		postedAt: daysAgo(3),
		createdAt: hoursAgo(4),
		status: "completed",
		isEvent: false,
		attempts: 1,
		errorMessage: null,
		retryAfter: null,
		evidence: "Recap of a past event, no upcoming date.",
		mediaCount: 6,
		eventIds: [],
		jobId: "job_0191",
	},
	{
		id: "rp_4975",
		handle: "ucrcareers",
		orgId: "org_career",
		orgName: "Career Center",
		caption:
			"Career Fair Prep Workshop - Thursday 2-4pm in HUB 302. Resume reviews included!",
		postUrl: "https://instagram.com/p/C9lA9",
		postedAt: daysAgo(4),
		createdAt: hoursAgo(4),
		status: "completed",
		isEvent: true,
		attempts: 1,
		errorMessage: null,
		retryAfter: null,
		evidence: "Thursday 2-4pm, HUB 302.",
		mediaCount: 1,
		eventIds: [{ id: "evt_0975", title: "Career Fair Prep Workshop" }],
		jobId: "job_0191",
	},
	{
		id: "rp_4970",
		handle: "ucrswe",
		orgId: "org_swe",
		orgName: "Society of Women Engineers",
		caption: "General meeting this Wednesday! 🍕",
		postUrl: "https://instagram.com/p/C9kZ1",
		postedAt: daysAgo(1),
		createdAt: hoursAgo(2),
		status: "pending",
		isEvent: null,
		attempts: 0,
		errorMessage: null,
		retryAfter: null,
		evidence: null,
		mediaCount: 1,
		eventIds: [],
		jobId: null,
	},
];

export const getMockRawPost = (id: string) =>
	MOCK_RAW_POSTS.find((p) => p.id === id);

// ============================================
// Messages (feedback table)
// ============================================

export type FeedbackStatus =
	| "pending"
	| "in_progress"
	| "resolved"
	| "archived";

export type MockFeedback = {
	id: string;
	name: string;
	email: string | null;
	isAnonymous: boolean;
	category:
		| "Organization Contact"
		| "Bug Report"
		| "Feature Request"
		| "General Feedback";
	organizationName: string | null;
	message: string;
	status: FeedbackStatus;
	createdAt: string;
};

export const MOCK_FEEDBACK: MockFeedback[] = [
	{
		id: "fb_77",
		name: "Maya Chen",
		email: "maya@example.com",
		isAnonymous: false,
		category: "Organization Contact",
		organizationName: "Bouldering Club",
		message:
			"Hi! We're a new club and would love for our events to show up on the site. Our Instagram is @ucrboulders.",
		status: "pending",
		createdAt: hoursAgo(14),
	},
	{
		id: "fb_76",
		name: "Anonymous",
		email: null,
		isAnonymous: true,
		category: "Bug Report",
		organizationName: null,
		message:
			"The event times on the week view look an hour off for me on Safari.",
		status: "in_progress",
		createdAt: daysAgo(1),
	},
	{
		id: "fb_75",
		name: "Luis R.",
		email: "luis@example.com",
		isAnonymous: false,
		category: "Feature Request",
		organizationName: null,
		message: "Could you add a way to export events to Google Calendar?",
		status: "pending",
		createdAt: daysAgo(2),
	},
	{
		id: "fb_74",
		name: "Priya S.",
		email: "priya@example.com",
		isAnonymous: false,
		category: "Organization Contact",
		organizationName: "Film Club",
		message: "Our handle changed to @ucr.filmclub, please update it.",
		status: "resolved",
		createdAt: daysAgo(6),
	},
	{
		id: "fb_73",
		name: "Anonymous",
		email: null,
		isAnonymous: true,
		category: "General Feedback",
		organizationName: null,
		message: "Love the site, use it every week!",
		status: "archived",
		createdAt: daysAgo(9),
	},
];

// ============================================
// Statistics
// ============================================

export type DailyStat = {
	date: string; // YYYY-MM-DD
	jobs: number;
	failedJobs: number;
	postsFetched: number;
	eventsCreated: number;
};

export const MOCK_DAILY_STATS: DailyStat[] = Array.from(
	{ length: 14 },
	(_, i) => {
		const d = new Date(MOCK_NOW.getTime() - (13 - i) * 24 * 60 * 60_000);
		// deterministic pseudo-random values
		const seed = (i * 37 + 11) % 17;
		return {
			date: d.toISOString().slice(0, 10),
			jobs: 3 + (seed % 4),
			failedJobs: seed % 5 === 0 ? 1 : 0,
			postsFetched: 90 + seed * 6,
			eventsCreated: 4 + (seed % 9),
		};
	},
);

export const MOCK_TOP_PROFILES = [
	{
		handle: "ucrasa",
		orgId: "org_asa",
		orgName: "Asian Student Association",
		scrapes: 14,
		posts: 31,
		events: 12,
	},
	{
		handle: "ucr_acm",
		orgId: "org_acm",
		orgName: "ACM at UCR",
		scrapes: 14,
		posts: 22,
		events: 10,
	},
	{
		handle: "ucrcareers",
		orgId: "org_career",
		orgName: "Career Center",
		scrapes: 14,
		posts: 19,
		events: 9,
	},
	{
		handle: "ucrhighlanders",
		orgId: "org_asucr",
		orgName: "ASUCR",
		scrapes: 14,
		posts: 27,
		events: 7,
	},
	{
		handle: "ucrswe",
		orgId: "org_swe",
		orgName: "Society of Women Engineers",
		scrapes: 13,
		posts: 15,
		events: 6,
	},
];

export const MOCK_MOST_VIEWED_ORGS = [
	{
		orgId: "org_asa",
		name: "Asian Student Association",
		viewed: 1_204,
		shared: 41,
	},
	{ orgId: "org_acm", name: "ACM at UCR", viewed: 988, shared: 30 },
	{ orgId: "org_asucr", name: "ASUCR", viewed: 742, shared: 12 },
	{ orgId: "org_dm", name: "Dance Marathon", viewed: 610, shared: 25 },
];

export const MOCK_MOST_SHARED_EVENTS = [
	{
		eventId: "evt_1001",
		title: "Winter Night Market",
		shared: 88,
		viewed: 1_530,
	},
	{
		eventId: "evt_0990",
		title: "Finals Destress Puppy Room",
		shared: 64,
		viewed: 1_102,
	},
	{
		eventId: "evt_0975",
		title: "Career Fair Prep Workshop",
		shared: 21,
		viewed: 640,
	},
	{ eventId: "evt_0991", title: "Holiday Potluck", shared: 17, viewed: 402 },
];

// ============================================
// Public site engagement
// ============================================
// Today the DB only stores running totals (events.viewed/shared,
// organizations.viewed/shared). Per-day trends need either a small
// engagement log table or PostHog (already installed) as the source.

export type DailyPublicStat = {
	date: string; // YYYY-MM-DD
	eventViews: number;
	eventShares: number;
	orgViews: number;
	orgShares: number;
};

export const MOCK_DAILY_PUBLIC: DailyPublicStat[] = Array.from(
	{ length: 14 },
	(_, i) => {
		const d = new Date(MOCK_NOW.getTime() - (13 - i) * 24 * 60 * 60_000);
		const seed = (i * 29 + 7) % 13;
		const weekend = [0, 6].includes(d.getUTCDay());
		return {
			date: d.toISOString().slice(0, 10),
			eventViews: (weekend ? 260 : 420) + seed * 18,
			eventShares: (weekend ? 9 : 16) + (seed % 7),
			orgViews: (weekend ? 90 : 150) + seed * 7,
			orgShares: 2 + (seed % 4),
		};
	},
);

export const MOCK_PUBLIC_TOTALS = {
	eventViews: 48_210,
	eventShares: 1_386,
	orgViews: 17_940,
	orgShares: 402,
	eventsWithViews: 612,
	orgsWithViews: 188,
};

export type EngagementRow = {
	id: string;
	name: string;
	org?: { id: string; name: string };
	viewed: number;
	shared: number;
	startAt?: string;
};

export const MOCK_EVENT_ENGAGEMENT: EngagementRow[] = [
	{
		id: "evt_1001",
		name: "Winter Night Market",
		org: { id: "org_asa", name: "Asian Student Association" },
		viewed: 1_530,
		shared: 88,
		startAt: minsAgo(-46 * 60),
	},
	{
		id: "evt_0990",
		name: "Finals Destress Puppy Room",
		org: { id: "org_asucr", name: "ASUCR" },
		viewed: 1_102,
		shared: 64,
		startAt: minsAgo(-16 * 60),
	},
	{
		id: "evt_1002",
		name: "Hack Night: Intro to Rust",
		org: { id: "org_acm", name: "ACM at UCR" },
		viewed: 811,
		shared: 19,
		startAt: minsAgo(-4 * 24 * 60),
	},
	{
		id: "evt_0975",
		name: "Career Fair Prep Workshop",
		org: { id: "org_career", name: "Career Center" },
		viewed: 640,
		shared: 21,
		startAt: daysAgo(6),
	},
	{
		id: "evt_0991",
		name: "Holiday Potluck",
		org: { id: "org_swe", name: "Society of Women Engineers" },
		viewed: 402,
		shared: 17,
		startAt: minsAgo(-3 * 24 * 60),
	},
	{
		id: "evt_0960",
		name: "Dance Marathon Kickoff",
		org: { id: "org_dm", name: "Dance Marathon" },
		viewed: 388,
		shared: 31,
		startAt: daysAgo(9),
	},
	{
		id: "evt_0951",
		name: "PCN Auditions",
		org: { id: "org_kaba", name: "KABABAYAN" },
		viewed: 296,
		shared: 12,
		startAt: minsAgo(-6 * 24 * 60),
	},
];

export const MOCK_ORG_ENGAGEMENT: EngagementRow[] = [
	{
		id: "org_asa",
		name: "Asian Student Association",
		viewed: 1_204,
		shared: 41,
	},
	{ id: "org_acm", name: "ACM at UCR", viewed: 988, shared: 30 },
	{ id: "org_asucr", name: "ASUCR", viewed: 742, shared: 12 },
	{ id: "org_dm", name: "Dance Marathon", viewed: 610, shared: 25 },
	{ id: "org_career", name: "Career Center", viewed: 455, shared: 6 },
	{ id: "org_kaba", name: "KABABAYAN", viewed: 390, shared: 18 },
];
