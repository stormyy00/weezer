/**
 * View/share counting for the public site, and the numbers behind
 * /admin/statistics.
 */

import { createServerFn } from "@tanstack/react-start";
import { desc, eq, gt, or, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { engagementDaily, events, organizations } from "@/db/schemas";
import { authenticate } from "@/middleware/auth";

/** Today's date in Pacific time, as the database sees it. */
const TODAY_PT = sql`(now() at time zone 'America/Los_Angeles')::date`;

const engagementSchema = z.object({
	kind: z.enum(["event", "organization"]),
	id: z.uuid(),
	action: z.enum(["viewed", "shared"]),
});
export type EngagementInput = z.infer<typeof engagementSchema>;

/** Count one view or share: the all-time total, then today's row. */
export const recordEngagement = createServerFn({ method: "POST" })
	.inputValidator(engagementSchema)
	.handler(async ({ data: { kind, id, action } }): Promise<void> => {
		const table = kind === "event" ? events : organizations;
		const updated = await db
			.update(table)
			.set({ [action]: sql`${table[action]} + 1` })
			.where(eq(table.id, id))
			.returning({ id: table.id });
		if (updated.length === 0) return;

		try {
			await db
				.insert(engagementDaily)
				.values({ day: TODAY_PT, kind, entityId: id, [action]: 1 })
				.onConflictDoUpdate({
					target: [
						engagementDaily.day,
						engagementDaily.kind,
						engagementDaily.entityId,
					],
					set: { [action]: sql`${engagementDaily[action]} + 1` },
				});
		} catch (error) {
			// The all-time total is already saved; never fail a visitor over a chart.
			console.error("Failed to record daily engagement:", error);
		}
	});

const rangeSchema = z.object({ days: z.number().int().min(1).max(90) });

export type DailyPublicStat = {
	date: string; // YYYY-MM-DD, Pacific
	eventViews: number;
	eventShares: number;
	orgViews: number;
	orgShares: number;
};

export type PublicStats = {
	daily: DailyPublicStat[];
	totals: Omit<DailyPublicStat, "date">;
	/** First day with daily numbers; null until something is counted. */
	countingSince: string | null;
};

export const getPublicStats = createServerFn()
	.middleware([authenticate])
	.inputValidator(rangeSchema)
	.handler(async ({ data }): Promise<PublicStats> => {
		const [daily, [totals]] = await Promise.all([
			db.execute<DailyPublicStat>(sql`
				select to_char(d.day, 'YYYY-MM-DD') as "date",
					coalesce(sum(e.viewed) filter (where e.kind = 'event'), 0)::int as "eventViews",
					coalesce(sum(e.shared) filter (where e.kind = 'event'), 0)::int as "eventShares",
					coalesce(sum(e.viewed) filter (where e.kind = 'organization'), 0)::int as "orgViews",
					coalesce(sum(e.shared) filter (where e.kind = 'organization'), 0)::int as "orgShares"
				from generate_series(0, ${data.days - 1}::int) as g(n)
				cross join lateral (select ${TODAY_PT} - g.n as day) d
				left join ${engagementDaily} e
					on e.day = d.day
					-- Repeats the range so only those days are read from the primary key
					and e.day > ${TODAY_PT} - ${data.days}::int
				group by d.day
				order by d.day
			`),
			db.execute<PublicStats["totals"] & { since: string | null }>(sql`
				select e.views as "eventViews", e.shares as "eventShares",
					o.views as "orgViews", o.shares as "orgShares",
					(select to_char(min(day), 'YYYY-MM-DD') from ${engagementDaily}) as since
				from
					(select coalesce(sum(viewed), 0)::int as views, coalesce(sum(shared), 0)::int as shares from ${events}) e,
					(select coalesce(sum(viewed), 0)::int as views, coalesce(sum(shared), 0)::int as shares from ${organizations}) o
			`),
		]);
		const { since, ...allTime } = totals;
		return { daily: [...daily], totals: allTime, countingSince: since };
	});

export type EngagementSort = "viewed" | "shared";

export type EngagementRow = {
	id: string;
	name: string;
	/** PT wall time with a UTC marker, like every event time. Events only. */
	startAt: string | null;
	viewed: number;
	shared: number;
};

/** The ten most viewed or most shared events or organizations, all time. */
export const getTopEngagement = createServerFn()
	.middleware([authenticate])
	.inputValidator(
		z.object({
			kind: z.enum(["event", "organization"]),
			sort: z.enum(["viewed", "shared"]),
		}),
	)
	.handler(async ({ data: { kind, sort } }): Promise<EngagementRow[]> => {
		const other = sort === "viewed" ? "shared" : "viewed";
		if (kind === "event") {
			const rows = await db
				.select({
					id: events.id,
					name: events.title,
					startAt: events.startAt,
					viewed: events.viewed,
					shared: events.shared,
				})
				.from(events)
				.where(or(gt(events.viewed, 0), gt(events.shared, 0)))
				.orderBy(desc(events[sort]), desc(events[other]), events.id)
				.limit(10);
			return rows.map((r) => ({
				...r,
				name: r.name || "Untitled",
				startAt: r.startAt?.toISOString() ?? null,
			}));
		}
		const rows = await db
			.select({
				id: organizations.id,
				name: organizations.name,
				viewed: organizations.viewed,
				shared: organizations.shared,
			})
			.from(organizations)
			.where(or(gt(organizations.viewed, 0), gt(organizations.shared, 0)))
			.orderBy(
				desc(organizations[sort]),
				desc(organizations[other]),
				organizations.id,
			)
			.limit(10);
		return rows.map((r) => ({ ...r, startAt: null }));
	});

export type DailyScraperStat = {
	date: string; // YYYY-MM-DD, Pacific
	jobs: number;
	failedJobs: number;
	postsFetched: number;
	eventsCreated: number;
};

export const getScraperStats = createServerFn()
	.middleware([authenticate])
	.inputValidator(rangeSchema)
	.handler(async ({ data }): Promise<DailyScraperStat[]> => {
		// Compare created_at itself (not its date) so its index is used.
		const rows = await db.execute<DailyScraperStat>(sql`
			select to_char(d.day, 'YYYY-MM-DD') as "date",
				count(j.id)::int as jobs,
				(count(j.id) filter (where j.status = 'failed'))::int as "failedJobs",
				coalesce(sum((j.counts->>'posts_fetched')::int), 0)::int as "postsFetched",
				coalesce(sum((j.counts->>'events_created')::int), 0)::int as "eventsCreated"
			from generate_series(0, ${data.days - 1}::int) as g(n)
			cross join lateral (select ${TODAY_PT} - g.n as day) d
			left join scrape_jobs j
				on j.created_at >= (d.day::timestamp at time zone 'America/Los_Angeles')
				and j.created_at < ((d.day + 1)::timestamp at time zone 'America/Los_Angeles')
			group by d.day
			order by d.day
		`);
		return [...rows];
	});
