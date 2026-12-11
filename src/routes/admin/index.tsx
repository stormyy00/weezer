import { createFileRoute, Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import {
	JobStatusBadge,
	MockBanner,
	PageHeader,
	ProgressBar,
	Section,
	SeverityDot,
	StatCard,
	formatDuration,
	timeAgo,
} from "@/components/admin/shared";
import { EntityLink } from "@/components/admin/entity-link";
import {
	JOB_TYPE_LABELS,
	MOCK_ALERTS,
	MOCK_JOBS,
	MOCK_NOW,
	MOCK_QUEUE_STATS,
	MOCK_RAW_POSTS,
	MOCK_SCHEDULE,
	MOCK_TOP_PROFILES,
} from "@/data/mock/admin";

export const Route = createFileRoute("/admin/")({
	component: RouteComponent,
});

const isToday = (iso: string) =>
	MOCK_NOW.getTime() - new Date(iso).getTime() < 24 * 60 * 60_000;

function RouteComponent() {
	const todayJobs = MOCK_JOBS.filter((j) => isToday(j.createdAt));
	const running = MOCK_JOBS.filter((j) => j.status === "running");
	const failedToday = todayJobs.filter(
		(j) => j.status === "failed" || j.status === "partial",
	).length;
	const errorsToday = todayJobs.reduce((n, j) => n + j.counts.errors, 0);
	const eventsToday = todayJobs.reduce((n, j) => n + j.counts.eventsCreated, 0);
	const postsToday = todayJobs.reduce((n, j) => n + j.counts.postsFetched, 0);
	const unread = MOCK_ALERTS.filter((a) => !a.read);
	const needsAttention = MOCK_RAW_POSTS.filter(
		(p) => p.status === "failed" || p.status === "rate_limited",
	);

	return (
		<div className="flex flex-col gap-6 p-4 md:p-6">
			<PageHeader
				title="Overview"
				description="Today's scraper activity, alerts, and anything that needs you."
				actions={
					<>
						<Button asChild variant="outline" size="sm">
							<Link to="/admin/alerts">View alerts ({unread.length})</Link>
						</Button>
						<Button
							asChild
							size="sm"
							className="bg-ucr-blue text-white hover:bg-ucr-blue/90 dark:bg-ucr-gold dark:text-black"
						>
							<Link to="/admin/jobs">Run a job</Link>
						</Button>
					</>
				}
			/>
			<MockBanner />

			<div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
				<StatCard
					label="Jobs today"
					value={todayJobs.length}
					sub={`${running.length} running`}
					to="/admin/jobs"
				/>
				<StatCard
					label="Failed / partial"
					value={failedToday}
					t={failedToday ? "red" : undefined}
					sub="last 24h"
					to="/admin/jobs"
				/>
				<StatCard
					label="Errors today"
					value={errorsToday}
					t={errorsToday ? "amber" : undefined}
					sub="across all jobs"
				/>
				<StatCard
					label="Posts fetched"
					value={postsToday}
					sub="last 24h"
					to="/admin/raw-posts"
				/>
				<StatCard
					label="Events created"
					value={eventsToday}
					t="green"
					sub="last 24h"
					to="/admin/events"
				/>
				<StatCard
					label="Queue pending"
					value={MOCK_QUEUE_STATS.pending}
					sub={`${MOCK_QUEUE_STATS.failed} failed · ${MOCK_QUEUE_STATS.rate_limited} rate limited`}
					to="/admin/queue"
				/>
			</div>

			{running.length > 0 && (
				<Section title="Running now">
					<div className="flex flex-col gap-4">
						{running.map((j) => (
							<div key={j.id} className="flex flex-col gap-2">
								<div className="flex flex-wrap items-center justify-between gap-2 text-sm">
									<div className="flex items-center gap-2">
										<EntityLink kind="job" id={j.id}>
											{JOB_TYPE_LABELS[j.type]}
										</EntityLink>
										<JobStatusBadge status={j.status} />
										<span className="text-muted-foreground">
											{j.currentStep}
										</span>
									</div>
									<span className="text-muted-foreground tabular-nums">
										{j.progress.done}/{j.progress.total} ·{" "}
										{formatDuration(j.startedAt, j.finishedAt)}
									</span>
								</div>
								<ProgressBar done={j.progress.done} total={j.progress.total} />
							</div>
						))}
					</div>
				</Section>
			)}

			<div className="grid gap-6 xl:grid-cols-3">
				<Section
					title="Recent jobs"
					className="xl:col-span-2"
					actions={
						<Link
							to="/admin/jobs"
							className="text-sm text-muted-foreground hover:underline"
						>
							All jobs
						</Link>
					}
				>
					<div className="divide-y">
						{MOCK_JOBS.slice(0, 5).map((j) => (
							<div
								key={j.id}
								className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm"
							>
								<div className="flex items-center gap-2 min-w-0">
									<JobStatusBadge status={j.status} />
									<EntityLink kind="job" id={j.id}>
										{JOB_TYPE_LABELS[j.type]}
									</EntityLink>
									<span className="text-muted-foreground capitalize">
										· {j.trigger}
									</span>
								</div>
								<div className="flex items-center gap-4 text-muted-foreground tabular-nums">
									<span>{j.counts.eventsCreated} events</span>
									<span>{j.counts.errors} errors</span>
									<span className="w-16 text-right">
										{timeAgo(j.createdAt)}
									</span>
								</div>
							</div>
						))}
					</div>
				</Section>

				<Section
					title="Alerts"
					actions={
						<Link
							to="/admin/alerts"
							className="text-sm text-muted-foreground hover:underline"
						>
							All alerts
						</Link>
					}
				>
					<div className="flex flex-col gap-3">
						{MOCK_ALERTS.slice(0, 5).map((a) => (
							<div key={a.id} className="flex gap-2.5 text-sm">
								<SeverityDot severity={a.severity} />
								<div className="min-w-0 -mt-1">
									<div className={a.read ? "" : "font-semibold"}>
										{a.links.jobId ? (
											<EntityLink kind="job" id={a.links.jobId}>
												{a.title}
											</EntityLink>
										) : (
											a.title
										)}
									</div>
									<div className="text-xs text-muted-foreground">
										{timeAgo(a.at)}
									</div>
								</div>
							</div>
						))}
					</div>
				</Section>
			</div>

			<div className="grid gap-6 xl:grid-cols-3">
				<Section
					title="Most scraped profiles (14 days)"
					className="xl:col-span-2"
				>
					<table className="w-full text-sm">
						<thead className="text-left text-xs uppercase text-muted-foreground">
							<tr>
								<th className="pb-2 font-medium">Profile</th>
								<th className="pb-2 font-medium text-right">Scrapes</th>
								<th className="pb-2 font-medium text-right">Posts</th>
								<th className="pb-2 font-medium text-right">Events</th>
							</tr>
						</thead>
						<tbody className="divide-y">
							{MOCK_TOP_PROFILES.map((p) => (
								<tr key={p.handle}>
									<td className="py-2">
										<EntityLink kind="organization" id={p.orgId}>
											{p.orgName}
										</EntityLink>
										<span className="ml-2 text-muted-foreground">
											@{p.handle}
										</span>
									</td>
									<td className="py-2 text-right tabular-nums">{p.scrapes}</td>
									<td className="py-2 text-right tabular-nums">{p.posts}</td>
									<td className="py-2 text-right tabular-nums">{p.events}</td>
								</tr>
							))}
						</tbody>
					</table>
				</Section>

				<div className="flex flex-col gap-6">
					<Section title="Schedule">
						<div className="flex flex-col gap-3 text-sm">
							{MOCK_SCHEDULE.map((s) => (
								<div
									key={s.id}
									className="flex items-start justify-between gap-2"
								>
									<div>
										<div className="font-medium">{s.name}</div>
										<div className="text-xs text-muted-foreground">
											{s.interval}
										</div>
									</div>
									<div className="text-right text-xs text-muted-foreground">
										{s.paused ? "Paused" : `Next ${timeAgo(s.nextRunAt)}`}
									</div>
								</div>
							))}
						</div>
					</Section>
					<Section title="Needs attention">
						<div className="flex flex-col gap-2 text-sm">
							{needsAttention.map((p) => (
								<div
									key={p.id}
									className="flex items-center justify-between gap-2"
								>
									<EntityLink kind="raw_post" id={p.id}>
										@{p.handle}
									</EntityLink>
									<span className="truncate text-xs text-muted-foreground">
										{p.errorMessage}
									</span>
								</div>
							))}
						</div>
					</Section>
				</div>
			</div>
		</div>
	);
}
