import { createFileRoute } from "@tanstack/react-router";
import { ArrowDown } from "lucide-react";
import { type ReactNode, useMemo, useState } from "react";
import { EntityLink } from "@/components/admin/entity-link";
import {
	FilterPills,
	formatDateTime,
	MockBanner,
	PageHeader,
	Section,
	StatCard,
} from "@/components/admin/shared";
import {
	type EngagementRow,
	MOCK_DAILY_PUBLIC,
	MOCK_DAILY_STATS,
	MOCK_EVENT_ENGAGEMENT,
	MOCK_ORG_ENGAGEMENT,
	MOCK_PUBLIC_TOTALS,
	MOCK_TOP_PROFILES,
} from "@/data/mock/admin";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/admin/statistics")({
	component: RouteComponent,
});

const dayLabel = (d: string) =>
	new Date(`${d}T12:00:00Z`).toLocaleDateString("en-US", {
		month: "short",
		day: "numeric",
		timeZone: "UTC",
	});

type Dated = { date: string };

/**
 * Single-series bar chart, one measure per chart (no dual axes).
 * Hover/focus shows the exact value; the Table toggle gives a non-visual view.
 */
const BarChart = <T extends Dated>({
	data,
	value,
	unit,
	highlight,
}: {
	data: T[];
	value: (d: T) => number;
	unit: string;
	highlight?: (d: T) => boolean;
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
						· {value(h).toLocaleString()} {unit}
					</>
				) : (
					`Max ${max.toLocaleString()} ${unit}/day`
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
								style={{
									height: `${(v / max) * 100}%`,
									minHeight: v ? 2 : 0,
								}}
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

const DailyTable = <T extends Dated>({
	data,
	cols,
}: {
	data: T[];
	cols: { label: string; value: (d: T) => number }[];
}) => (
	<table className="w-full text-sm">
		<thead className="text-left text-xs uppercase text-muted-foreground">
			<tr>
				<th className="pb-2 font-medium">Day</th>
				{cols.map((c) => (
					<th key={c.label} className="pb-2 text-right font-medium">
						{c.label}
					</th>
				))}
			</tr>
		</thead>
		<tbody className="divide-y tabular-nums">
			{data.map((d) => (
				<tr key={d.date}>
					<td className="py-1.5">{dayLabel(d.date)}</td>
					{cols.map((c) => (
						<td key={c.label} className="py-1.5 text-right">
							{c.value(d).toLocaleString()}
						</td>
					))}
				</tr>
			))}
		</tbody>
	</table>
);

const RankList = ({
	rows,
}: {
	rows: { key: string; label: ReactNode; value: number; unit: string }[];
}) => {
	const max = Math.max(1, ...rows.map((r) => r.value));
	return (
		<div className="flex flex-col gap-3">
			{rows.map((r) => (
				<div key={r.key} className="text-sm">
					<div className="flex items-center justify-between gap-2">
						{r.label}
						<span className="shrink-0 whitespace-nowrap tabular-nums text-muted-foreground">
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

type SortKey = "viewed" | "shared" | "rate";
const shareRate = (r: EngagementRow) => (r.viewed ? r.shared / r.viewed : 0);

const SortHeader = ({
	k,
	sort,
	setSort,
	children,
}: {
	k: SortKey;
	sort: SortKey;
	setSort: (k: SortKey) => void;
	children: ReactNode;
}) => (
	<th className="pb-2 text-right font-medium">
		<button
			type="button"
			onClick={() => setSort(k)}
			className={cn(
				"inline-flex items-center gap-1 uppercase",
				sort === k && "text-foreground",
			)}
		>
			{children}
			{sort === k && <ArrowDown className="size-3" />}
		</button>
	</th>
);

/** Sortable views / shares / share-rate table for events or orgs. */
const EngagementTable = ({
	rows,
	kind,
}: {
	rows: EngagementRow[];
	kind: "event" | "organization";
}) => {
	const [sort, setSort] = useState<SortKey>("viewed");
	const sorted = useMemo(
		() =>
			[...rows].sort((a, b) =>
				sort === "rate" ? shareRate(b) - shareRate(a) : b[sort] - a[sort],
			),
		[rows, sort],
	);
	return (
		<div className="overflow-x-auto">
			<table className="w-full text-sm">
				<thead className="text-left text-xs uppercase text-muted-foreground">
					<tr>
						<th className="pb-2 font-medium">
							{kind === "event" ? "Event" : "Organization"}
						</th>
						<SortHeader k="viewed" sort={sort} setSort={setSort}>
							Views
						</SortHeader>
						<SortHeader k="shared" sort={sort} setSort={setSort}>
							Shares
						</SortHeader>
						<SortHeader k="rate" sort={sort} setSort={setSort}>
							Share rate
						</SortHeader>
					</tr>
				</thead>
				<tbody className="divide-y tabular-nums">
					{sorted.map((r) => (
						<tr key={r.id}>
							<td className="py-2 pr-3">
								<EntityLink kind={kind} id={r.id}>
									{r.name}
								</EntityLink>
								{(r.org || r.startAt) && (
									<div className="text-xs text-muted-foreground">
										{r.org?.name}
										{r.org && r.startAt && " · "}
										{r.startAt && formatDateTime(r.startAt)}
									</div>
								)}
							</td>
							<td className="py-2 text-right">{r.viewed.toLocaleString()}</td>
							<td className="py-2 text-right">{r.shared.toLocaleString()}</td>
							<td className="py-2 text-right">
								{(shareRate(r) * 100).toFixed(1)}%
							</td>
						</tr>
					))}
				</tbody>
			</table>
		</div>
	);
};

const topBy = (
	rows: EngagementRow[],
	key: "viewed" | "shared",
	kind: "event" | "organization",
) =>
	[...rows]
		.sort((a, b) => b[key] - a[key])
		.slice(0, 5)
		.map((r) => ({
			key: r.id,
			label: (
				<EntityLink kind={kind} id={r.id}>
					{r.name}
				</EntityLink>
			),
			value: r[key],
			unit: key === "viewed" ? "views" : "shares",
		}));

function RouteComponent() {
	const [tab, setTab] = useState<"public" | "scraper">("public");
	const [range, setRange] = useState<"7" | "14">("14");
	const [asTable, setAsTable] = useState(false);
	const n = range === "7" ? -7 : -14;

	return (
		<div className="flex flex-col gap-6 p-4 md:p-6">
			<PageHeader
				title="Statistics"
				description="What people do on the public site, and how the scraper is doing over time."
				actions={
					<div className="flex flex-wrap items-center gap-3">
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
			<FilterPills<"public" | "scraper">
				value={tab}
				onChange={setTab}
				options={[
					{ value: "public", label: "Public site" },
					{ value: "scraper", label: "Scraper" },
				]}
			/>

			{tab === "public" ? (
				<PublicStats
					data={MOCK_DAILY_PUBLIC.slice(n)}
					range={range}
					asTable={asTable}
				/>
			) : (
				<ScraperStats
					data={MOCK_DAILY_STATS.slice(n)}
					range={range}
					asTable={asTable}
				/>
			)}
		</div>
	);
}

const PublicStats = ({
	data,
	range,
	asTable,
}: {
	data: typeof MOCK_DAILY_PUBLIC;
	range: string;
	asTable: boolean;
}) => {
	const sum = (f: (d: (typeof data)[number]) => number) =>
		data.reduce((acc, d) => acc + f(d), 0);
	const ev = sum((d) => d.eventViews);
	const es = sum((d) => d.eventShares);
	const ov = sum((d) => d.orgViews);
	const os = sum((d) => d.orgShares);
	const t = MOCK_PUBLIC_TOTALS;

	return (
		<>
			<MockBanner note="All-time totals and the top lists come from the existing viewed/shared columns. Daily trends need an engagement log table or PostHog in Part 2." />

			<div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
				<StatCard
					label="Event views"
					value={ev.toLocaleString()}
					sub={`last ${range} days · ${t.eventViews.toLocaleString()} all time`}
				/>
				<StatCard
					label="Event shares"
					value={es.toLocaleString()}
					sub={`last ${range} days · ${t.eventShares.toLocaleString()} all time`}
				/>
				<StatCard
					label="Org views"
					value={ov.toLocaleString()}
					sub={`last ${range} days · ${t.orgViews.toLocaleString()} all time`}
				/>
				<StatCard
					label="Org shares"
					value={os.toLocaleString()}
					sub={`last ${range} days · ${t.orgShares.toLocaleString()} all time`}
				/>
				<StatCard
					label="Event share rate"
					value={`${((es / Math.max(1, ev)) * 100).toFixed(1)}%`}
					t="green"
					sub="shares per view"
				/>
			</div>

			{asTable ? (
				<Section title="Daily public engagement">
					<DailyTable
						data={data}
						cols={[
							{ label: "Event views", value: (d) => d.eventViews },
							{ label: "Event shares", value: (d) => d.eventShares },
							{ label: "Org views", value: (d) => d.orgViews },
							{ label: "Org shares", value: (d) => d.orgShares },
						]}
					/>
				</Section>
			) : (
				<div className="grid gap-6 md:grid-cols-2">
					<Section title="Event views per day">
						<BarChart data={data} value={(d) => d.eventViews} unit="views" />
					</Section>
					<Section title="Event shares per day">
						<BarChart data={data} value={(d) => d.eventShares} unit="shares" />
					</Section>
					<Section title="Org profile views per day">
						<BarChart data={data} value={(d) => d.orgViews} unit="views" />
					</Section>
					<Section title="Org profile shares per day">
						<BarChart data={data} value={(d) => d.orgShares} unit="shares" />
					</Section>
				</div>
			)}

			<div className="grid gap-6 xl:grid-cols-2">
				<Section title="Events: views and shares">
					<EngagementTable rows={MOCK_EVENT_ENGAGEMENT} kind="event" />
				</Section>
				<Section title="Organizations: views and shares">
					<EngagementTable rows={MOCK_ORG_ENGAGEMENT} kind="organization" />
				</Section>
			</div>

			<div className="grid gap-6 md:grid-cols-2 xl:grid-cols-4">
				<Section title="Most viewed events">
					<RankList rows={topBy(MOCK_EVENT_ENGAGEMENT, "viewed", "event")} />
				</Section>
				<Section title="Most shared events">
					<RankList rows={topBy(MOCK_EVENT_ENGAGEMENT, "shared", "event")} />
				</Section>
				<Section title="Most viewed orgs">
					<RankList
						rows={topBy(MOCK_ORG_ENGAGEMENT, "viewed", "organization")}
					/>
				</Section>
				<Section title="Most shared orgs">
					<RankList
						rows={topBy(MOCK_ORG_ENGAGEMENT, "shared", "organization")}
					/>
				</Section>
			</div>
		</>
	);
};

const ScraperStats = ({
	data,
	range,
	asTable,
}: {
	data: typeof MOCK_DAILY_STATS;
	range: string;
	asTable: boolean;
}) => {
	const sum = (f: (d: (typeof data)[number]) => number) =>
		data.reduce((acc, d) => acc + f(d), 0);
	const jobs = sum((d) => d.jobs);
	const failed = sum((d) => d.failedJobs);

	return (
		<>
			<MockBanner note="Job stats need the Part 2 job table." />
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
					<DailyTable
						data={data}
						cols={[
							{ label: "Jobs", value: (d) => d.jobs },
							{ label: "Failed", value: (d) => d.failedJobs },
							{ label: "Posts", value: (d) => d.postsFetched },
							{ label: "Events", value: (d) => d.eventsCreated },
						]}
					/>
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
		</>
	);
};
