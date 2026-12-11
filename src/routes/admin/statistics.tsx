import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { EntityLink } from "@/components/admin/entity-link";
import {
	FilterPills,
	MockBanner,
	PageHeader,
	Section,
	StatCard,
} from "@/components/admin/shared";
import {
	type DailyStat,
	MOCK_DAILY_STATS,
	MOCK_MOST_SHARED_EVENTS,
	MOCK_MOST_VIEWED_ORGS,
	MOCK_TOP_PROFILES,
} from "@/data/mock/admin";

export const Route = createFileRoute("/admin/statistics")({
	component: RouteComponent,
});

const dayLabel = (d: string) =>
	new Date(`${d}T12:00:00Z`).toLocaleDateString("en-US", {
		month: "short",
		day: "numeric",
		timeZone: "UTC",
	});

/**
 * Single-series bar chart, one measure per chart (no dual axes).
 * Hover shows the exact value; the table toggle gives a non-visual view.
 */
const BarChart = ({
	data,
	value,
	unit,
	highlight,
}: {
	data: DailyStat[];
	value: (d: DailyStat) => number;
	unit: string;
	highlight?: (d: DailyStat) => boolean;
}) => {
	const [hover, setHover] = useState<number | null>(null);
	const max = Math.max(1, ...data.map(value));
	const h = hover !== null ? data[hover] : null;
	return (
		<div>
			<div className="mb-2 h-5 text-sm tabular-nums text-muted-foreground">
				{h ? (
					<>
						<span className="font-medium text-foreground">
							{dayLabel(h.date)}
						</span>{" "}
						· {value(h)} {unit}
					</>
				) : (
					`Max ${max} ${unit}/day`
				)}
			</div>
			<div className="relative flex h-40 items-end gap-[2px] border-b border-border">
				{data.map((d, i) => {
					const v = value(d);
					return (
						<button
							type="button"
							key={d.date}
							className="flex h-full flex-1 items-end cursor-default focus-visible:outline-2 focus-visible:outline-ring"
							onMouseEnter={() => setHover(i)}
							onMouseLeave={() => setHover(null)}
							onFocus={() => setHover(i)}
							onBlur={() => setHover(null)}
							aria-label={`${dayLabel(d.date)}: ${v} ${unit}`}
						>
							<div
								className={`w-full rounded-t-[4px] transition-opacity ${
									highlight?.(d) ? "bg-red-500" : "bg-ucr-blue dark:bg-ucr-gold"
								} ${hover !== null && hover !== i ? "opacity-40" : ""}`}
								style={{ height: `${(v / max) * 100}%`, minHeight: v ? 2 : 0 }}
							/>
						</button>
					);
				})}
			</div>
			<div className="mt-1 flex justify-between text-[11px] text-muted-foreground">
				<span>{dayLabel(data[0].date)}</span>
				<span>{dayLabel(data[data.length - 1].date)}</span>
			</div>
		</div>
	);
};

function RouteComponent() {
	const [range, setRange] = useState<"7" | "14">("14");
	const [asTable, setAsTable] = useState(false);
	const data = MOCK_DAILY_STATS.slice(range === "7" ? -7 : -14);
	const sum = (f: (d: DailyStat) => number) =>
		data.reduce((n, d) => n + f(d), 0);
	const jobs = sum((d) => d.jobs);
	const failed = sum((d) => d.failedJobs);

	return (
		<div className="flex flex-col gap-6 p-4 md:p-6">
			<PageHeader
				title="Statistics"
				description="How the scraper is doing over time, and what people look at on the public site."
				actions={
					<div className="flex items-center gap-3">
						<FilterPills<"7" | "14">
							value={range}
							onChange={setRange}
							options={[
								{ value: "7", label: "7 days" },
								{ value: "14", label: "14 days" },
							]}
						/>
						<FilterPills<"chart" | "table">
							value={asTable ? "table" : "chart"}
							onChange={(v) => setAsTable(v === "table")}
							options={[
								{ value: "chart", label: "Charts" },
								{ value: "table", label: "Table" },
							]}
						/>
					</div>
				}
			/>
			<MockBanner note="Job stats need the Part 2 job table; views and shares already exist in the database." />

			<div className="grid grid-cols-2 gap-3 md:grid-cols-4">
				<StatCard label="Jobs run" value={jobs} sub={`last ${range} days`} />
				<StatCard
					label="Error rate"
					value={`${((failed / Math.max(1, jobs)) * 100).toFixed(1)}%`}
					t={failed ? "amber" : undefined}
					sub={`${failed} failed jobs`}
				/>
				<StatCard
					label="Posts fetched"
					value={sum((d) => d.postsFetched).toLocaleString()}
				/>
				<StatCard
					label="Events created"
					value={sum((d) => d.eventsCreated)}
					t="green"
				/>
			</div>

			{asTable ? (
				<Section title="Daily numbers">
					<table className="w-full text-sm">
						<thead className="text-left text-xs uppercase text-muted-foreground">
							<tr>
								<th className="pb-2 font-medium">Day</th>
								<th className="pb-2 text-right font-medium">Jobs</th>
								<th className="pb-2 text-right font-medium">Failed</th>
								<th className="pb-2 text-right font-medium">Posts</th>
								<th className="pb-2 text-right font-medium">Events</th>
							</tr>
						</thead>
						<tbody className="divide-y tabular-nums">
							{data.map((d) => (
								<tr key={d.date}>
									<td className="py-1.5">{dayLabel(d.date)}</td>
									<td className="py-1.5 text-right">{d.jobs}</td>
									<td className="py-1.5 text-right">{d.failedJobs}</td>
									<td className="py-1.5 text-right">{d.postsFetched}</td>
									<td className="py-1.5 text-right">{d.eventsCreated}</td>
								</tr>
							))}
						</tbody>
					</table>
				</Section>
			) : (
				<div className="grid gap-6 xl:grid-cols-3">
					<Section title="Jobs per day">
						<BarChart
							data={data}
							value={(d) => d.jobs}
							unit="jobs"
							highlight={(d) => d.failedJobs > 0}
						/>
						<p className="mt-2 text-xs text-muted-foreground">
							Red bars: days with at least one failed job.
						</p>
					</Section>
					<Section title="Posts fetched per day">
						<BarChart data={data} value={(d) => d.postsFetched} unit="posts" />
					</Section>
					<Section title="Events created per day">
						<BarChart
							data={data}
							value={(d) => d.eventsCreated}
							unit="events"
						/>
					</Section>
				</div>
			)}

			<div className="grid gap-6 xl:grid-cols-3">
				<Section title="Most scraped profiles">
					<RankList
						rows={MOCK_TOP_PROFILES.map((p) => ({
							key: p.handle,
							label: (
								<EntityLink kind="organization" id={p.orgId}>
									{p.orgName}
								</EntityLink>
							),
							value: p.events,
							unit: "events",
						}))}
					/>
				</Section>
				<Section title="Most viewed organizations">
					<RankList
						rows={MOCK_MOST_VIEWED_ORGS.map((o) => ({
							key: o.orgId,
							label: (
								<EntityLink kind="organization" id={o.orgId}>
									{o.name}
								</EntityLink>
							),
							value: o.viewed,
							unit: "views",
						}))}
					/>
				</Section>
				<Section title="Most shared events">
					<RankList
						rows={MOCK_MOST_SHARED_EVENTS.map((e) => ({
							key: e.eventId,
							label: (
								<EntityLink kind="event" id={e.eventId}>
									{e.title}
								</EntityLink>
							),
							value: e.shared,
							unit: "shares",
						}))}
					/>
				</Section>
			</div>
		</div>
	);
}

const RankList = ({
	rows,
}: {
	rows: { key: string; label: React.ReactNode; value: number; unit: string }[];
}) => {
	const max = Math.max(1, ...rows.map((r) => r.value));
	return (
		<div className="flex flex-col gap-3">
			{rows.map((r) => (
				<div key={r.key} className="text-sm">
					<div className="flex items-center justify-between gap-2">
						{r.label}
						<span className="tabular-nums text-muted-foreground">
							{r.value.toLocaleString()} {r.unit}
						</span>
					</div>
					<div className="mt-1 h-1.5 w-full rounded-full bg-muted">
						<div
							className="h-full rounded-full bg-ucr-blue dark:bg-ucr-gold"
							style={{ width: `${(r.value / max) * 100}%` }}
						/>
					</div>
				</div>
			))}
		</div>
	);
};
