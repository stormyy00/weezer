import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, Copy, RotateCcw, Square } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
	FilterPills,
	JobStatusBadge,
	KeyValue,
	MockBanner,
	PageHeader,
	ProgressBar,
	Section,
	StatCard,
	ToneBadge,
	formatDateTime,
	formatDuration,
	useMockNotice,
} from "@/components/admin/shared";
import { EntityLink } from "@/components/admin/entity-link";
import {
	JOB_TYPE_LABELS,
	MOCK_ALERTS,
	getMockJob,
	type JobItemKind,
	type JobLogLevel,
} from "@/data/mock/admin";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/admin/jobs/$id")({
	component: RouteComponent,
});

const actionTone = {
	created: "green",
	updated: "blue",
	skipped: "gray",
	failed: "red",
} as const;

const profileTone = {
	ok: "green",
	rate_limited: "amber",
	error: "red",
	skipped: "gray",
} as const;

function RouteComponent() {
	const { id } = Route.useParams();
	const job = getMockJob(id);
	const [logLevel, setLogLevel] = useState<"all" | JobLogLevel>("all");
	const [itemKind, setItemKind] = useState<"all" | JobItemKind>("all");
	const [notice, notify] = useMockNotice();

	if (!job) {
		return (
			<div className="p-6">
				<div className="rounded-2xl border border-dashed p-10 text-center">
					<h1 className="text-xl font-semibold">Job not found</h1>
					<p className="mt-2 text-muted-foreground">No job with id {id}.</p>
					<Button asChild className="mt-4">
						<Link to="/admin/jobs">Back to jobs</Link>
					</Button>
				</div>
			</div>
		);
	}

	const alerts = MOCK_ALERTS.filter((a) => a.links.jobId === job.id);
	const logs = job.logs.filter(
		(l) => logLevel === "all" || l.level === logLevel,
	);
	const items = job.items.filter(
		(i) => itemKind === "all" || i.kind === itemKind,
	);
	const isActive = job.status === "running" || job.status === "queued";

	return (
		<div className="flex flex-col gap-6 p-4 md:p-6">
			<Link
				to="/admin/jobs"
				className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:underline w-fit"
			>
				<ArrowLeft className="size-4" /> All jobs
			</Link>
			<PageHeader
				title={JOB_TYPE_LABELS[job.type]}
				description={`${job.id} · ${job.trigger === "manual" ? `started by ${job.triggeredBy}` : "scheduled run"} · ${formatDateTime(job.startedAt)}`}
				actions={
					<>
						{isActive ? (
							<Button
								variant="destructive"
								size="sm"
								onClick={() => notify(`POST /api/jobs/${job.id}/cancel`)}
							>
								<Square /> Cancel job
							</Button>
						) : (
							<Button
								variant="outline"
								size="sm"
								onClick={() =>
									notify(
										`POST /api/jobs ${JSON.stringify({ type: job.type, params: job.params })}`,
									)
								}
							>
								<RotateCcw /> Run again with same params
							</Button>
						)}
					</>
				}
			/>
			<MockBanner />

			<div className="flex flex-wrap items-center gap-3">
				<JobStatusBadge status={job.status} />
				{job.currentStep && (
					<span className="text-sm text-muted-foreground">
						{job.currentStep}
					</span>
				)}
			</div>
			<div>
				<ProgressBar
					done={job.progress.done}
					total={job.progress.total}
					className="h-3"
				/>
				<div className="mt-1 text-xs text-muted-foreground tabular-nums">
					{job.progress.done} of {job.progress.total} ·{" "}
					{formatDuration(job.startedAt, job.finishedAt)}
				</div>
			</div>

			{job.errorSummary && (
				<div
					className={cn(
						"rounded-lg border p-3 text-sm",
						job.status === "failed"
							? "border-red-300 bg-red-50 text-red-900 dark:border-red-800 dark:bg-red-900/20 dark:text-red-200"
							: "border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-800 dark:bg-amber-900/20 dark:text-amber-200",
					)}
				>
					<span className="font-semibold">
						{job.status === "failed" ? "Error: " : "Note: "}
					</span>
					<span className="font-mono text-xs">{job.errorSummary}</span>
				</div>
			)}

			<div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
				<StatCard label="Posts fetched" value={job.counts.postsFetched} />
				<StatCard label="Posts processed" value={job.counts.postsProcessed} />
				<StatCard
					label="Events created"
					value={job.counts.eventsCreated}
					t={job.counts.eventsCreated ? "green" : undefined}
				/>
				<StatCard label="Events updated" value={job.counts.eventsUpdated} />
				<StatCard label="Orgs discovered" value={job.counts.orgsDiscovered} />
				<StatCard
					label="Errors"
					value={job.counts.errors}
					t={job.counts.errors ? "red" : undefined}
				/>
			</div>

			<div className="grid gap-6 xl:grid-cols-3">
				<div className="flex flex-col gap-6 xl:col-span-2">
					<Section
						title={`Items touched (${job.items.length})`}
						actions={
							<FilterPills<"all" | JobItemKind>
								value={itemKind}
								onChange={setItemKind}
								options={[
									{ value: "all", label: "All" },
									{ value: "event", label: "Events" },
									{ value: "raw_post", label: "Raw posts" },
									{ value: "organization", label: "Orgs" },
								]}
							/>
						}
					>
						{items.length === 0 ? (
							<p className="text-sm text-muted-foreground">
								Nothing recorded for this filter.
							</p>
						) : (
							<div className="divide-y">
								{items.map((i) => (
									<div
										key={`${i.kind}-${i.id}`}
										className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm"
									>
										<div className="flex items-center gap-2 min-w-0">
											<ToneBadge t={actionTone[i.action]}>{i.action}</ToneBadge>
											<EntityLink kind={i.kind} id={i.id} icon>
												{i.label}
											</EntityLink>
										</div>
										{i.detail && (
											<span className="text-xs text-muted-foreground">
												{i.detail}
											</span>
										)}
									</div>
								))}
							</div>
						)}
					</Section>

					{job.profiles.length > 0 && (
						<Section title={`Profiles (${job.profiles.length} shown)`}>
							<table className="w-full text-sm">
								<thead className="text-left text-xs uppercase text-muted-foreground">
									<tr>
										<th className="pb-2 font-medium">Organization</th>
										<th className="pb-2 font-medium">Status</th>
										<th className="pb-2 font-medium text-right">Posts</th>
										<th className="pb-2 font-medium text-right">Events</th>
										<th className="pb-2 font-medium text-right">Time</th>
									</tr>
								</thead>
								<tbody className="divide-y">
									{job.profiles.map((p) => (
										<tr key={p.handle}>
											<td className="py-2">
												<EntityLink kind="organization" id={p.orgId}>
													{p.orgName}
												</EntityLink>
												<a
													href={`https://instagram.com/${p.handle}`}
													target="_blank"
													rel="noopener noreferrer"
													className="ml-2 text-xs text-muted-foreground hover:underline"
												>
													@{p.handle}
												</a>
											</td>
											<td className="py-2">
												<ToneBadge t={profileTone[p.status]}>
													{p.status.replace("_", " ")}
												</ToneBadge>
											</td>
											<td className="py-2 text-right tabular-nums">
												{p.postsFetched}
											</td>
											<td className="py-2 text-right tabular-nums">
												{p.eventsCreated}
											</td>
											<td className="py-2 text-right tabular-nums">
												{(p.durationMs / 1000).toFixed(1)}s
											</td>
										</tr>
									))}
								</tbody>
							</table>
						</Section>
					)}

					<Section
						title="Log"
						actions={
							<FilterPills<"all" | JobLogLevel>
								value={logLevel}
								onChange={setLogLevel}
								options={[
									{ value: "all", label: "All" },
									{ value: "info", label: "Info" },
									{ value: "warn", label: "Warn" },
									{ value: "error", label: "Error" },
								]}
							/>
						}
					>
						<ol className="flex flex-col gap-1 rounded-md bg-neutral-950 p-3 font-mono text-xs text-neutral-200">
							{logs.map((l, idx) => (
								<li key={idx} className="flex gap-3">
									<span className="text-neutral-500 shrink-0">
										{new Date(l.at).toLocaleTimeString("en-US", {
											timeZone: "America/Los_Angeles",
											hour12: false,
										})}
									</span>
									<span
										className={cn(
											"w-10 shrink-0 uppercase",
											l.level === "info" && "text-sky-400",
											l.level === "warn" && "text-amber-400",
											l.level === "error" && "text-red-400",
										)}
									>
										{l.level}
									</span>
									<span className="break-all">{l.message}</span>
								</li>
							))}
							{logs.length === 0 && (
								<li className="text-neutral-500">
									No log lines at this level.
								</li>
							)}
						</ol>
					</Section>
				</div>

				<div className="flex flex-col gap-6">
					<Section title="Run details">
						<KeyValue
							rows={[
								["Job id", <span className="font-mono">{job.id}</span>],
								["Type", JOB_TYPE_LABELS[job.type]],
								["Trigger", <span className="capitalize">{job.trigger}</span>],
								["Started by", job.triggeredBy ?? "Scheduler"],
								["Queued", formatDateTime(job.createdAt)],
								["Started", formatDateTime(job.startedAt)],
								["Finished", formatDateTime(job.finishedAt)],
								["Duration", formatDuration(job.startedAt, job.finishedAt)],
								["Worker", job.worker.host],
								["Version", job.worker.version],
								["LLM model", job.worker.llmModel ?? "—"],
							]}
						/>
					</Section>
					<Section
						title="Parameters"
						actions={
							<Button
								size="icon-sm"
								variant="ghost"
								aria-label="Copy params"
								onClick={() =>
									navigator.clipboard?.writeText(
										JSON.stringify(job.params, null, 2),
									)
								}
							>
								<Copy />
							</Button>
						}
					>
						<pre className="overflow-x-auto rounded-md bg-muted p-3 font-mono text-xs">
							{JSON.stringify(job.params, null, 2)}
						</pre>
					</Section>
					<Section title={`Alerts from this job (${alerts.length})`}>
						{alerts.length === 0 ? (
							<p className="text-sm text-muted-foreground">None.</p>
						) : (
							<div className="flex flex-col gap-2 text-sm">
								{alerts.map((a) => (
									<Link
										key={a.id}
										to="/admin/alerts"
										search={{ id: a.id }}
										className="rounded-md border p-2 hover:bg-muted"
									>
										<div className="font-medium">{a.title}</div>
										<div className="text-xs text-muted-foreground">
											{a.message}
										</div>
									</Link>
								))}
							</div>
						)}
					</Section>
				</div>
			</div>
			{notice}
		</div>
	);
}
