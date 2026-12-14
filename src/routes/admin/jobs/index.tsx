import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Pause, Play, Zap } from "lucide-react";
import { useMemo, useState } from "react";
import { EntityLink } from "@/components/admin/entity-link";
import { LaunchPanel } from "@/components/admin/jobs/launch-dialogs";
import {
	errorText,
	FilterPills,
	formatDateTime,
	formatDuration,
	JobStatusBadge,
	PageHeader,
	ProgressBar,
	Section,
	timeAgo,
	useNotice,
} from "@/components/admin/shared";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
	JOB_TYPE_LABELS,
	type JobStatus,
	type JobType,
} from "@/data/mock/admin";
import {
	getAdminJobs,
	getQueueStats,
	getSchedule,
	launchJob,
	scheduleAction,
} from "@/fn/jobs";

export const Route = createFileRoute("/admin/jobs/")({
	component: RouteComponent,
});

type StatusFilter = "all" | JobStatus;
type TypeFilter = "all" | JobType;

function RouteComponent() {
	const [status, setStatus] = useState<StatusFilter>("all");
	const [type, setType] = useState<TypeFilter>("all");
	const [q, setQ] = useState("");
	const [notice, notify] = useNotice();
	const navigate = useNavigate();
	const qc = useQueryClient();

	const jobsQuery = useQuery({
		queryKey: ["admin-jobs"],
		queryFn: () => getAdminJobs({ data: {} }),
		refetchInterval: 5000,
	});
	const allJobs = jobsQuery.data ?? [];
	const scheduleQuery = useQuery({
		queryKey: ["admin-schedule"],
		queryFn: () => getSchedule(),
		refetchInterval: 30_000,
	});
	const queueQuery = useQuery({
		queryKey: ["admin-queue-stats"],
		queryFn: () => getQueueStats(),
	});

	const launch = useMutation({
		mutationFn: (r: Parameters<typeof launchJob>[0]["data"]) =>
			launchJob({ data: r }),
		onSuccess: ({ id }) => {
			qc.invalidateQueries({ queryKey: ["admin-jobs"] });
			navigate({ to: "/admin/jobs/$id", params: { id } });
		},
		onError: (e) => notify(`Could not start job: ${errorText(e)}`, true),
	});
	const schedule = useMutation({
		mutationFn: (v: { id: string; action: "run-now" | "pause" | "resume" }) =>
			scheduleAction({ data: v }),
		onSuccess: (_r, v) => {
			notify(
				v.action === "run-now"
					? "Queued a run"
					: v.action === "pause"
						? "Schedule paused (until resumed or the scraper restarts)"
						: "Schedule resumed",
			);
			qc.invalidateQueries({ queryKey: ["admin-schedule"] });
			qc.invalidateQueries({ queryKey: ["admin-jobs"] });
		},
		onError: (e) => notify(errorText(e), true),
	});

	const jobs = useMemo(
		() =>
			allJobs.filter(
				(j) =>
					(status === "all" || j.status === status) &&
					(type === "all" || j.type === type) &&
					(!q ||
						j.id.includes(q) ||
						JSON.stringify(j.params).toLowerCase().includes(q.toLowerCase())),
			),
		[allJobs, status, type, q],
	);

	const count = (s: JobStatus) => allJobs.filter((j) => j.status === s).length;

	return (
		<div className="flex flex-col gap-6 p-4 md:p-6">
			<PageHeader
				title="Jobs"
				description="Start scraper jobs, watch them run, and dig into what each run did."
			/>
			<Section title="Start a job">
				<LaunchPanel
					onLaunch={(r) => launch.mutate(r)}
					queue={queueQuery.data}
				/>
			</Section>

			<Section title="Schedule">
				<div className="divide-y">
					{scheduleQuery.data?.error && (
						<p className="py-2.5 text-sm text-red-600 dark:text-red-400">
							Can't reach the scraper: {scheduleQuery.data.error}
						</p>
					)}
					{scheduleQuery.data?.schedule.map((s) => (
						<div
							key={s.id}
							className="flex flex-wrap items-center justify-between gap-3 py-2.5 text-sm"
						>
							<div>
								<div className="font-medium">{s.name}</div>
								<div className="text-xs text-muted-foreground">
									{s.interval} · last run {timeAgo(s.lastRunAt)}
									{s.lastStatus && <> · {s.lastStatus}</>}
								</div>
							</div>
							<div className="flex items-center gap-2">
								<span className="text-xs text-muted-foreground mr-2">
									{s.paused ? "Paused" : `Next run ${timeAgo(s.nextRunAt)}`}
								</span>
								<Button
									size="sm"
									variant="outline"
									disabled={schedule.isPending}
									onClick={() =>
										schedule.mutate({ id: s.id, action: "run-now" })
									}
								>
									<Zap /> Run now
								</Button>
								<Button
									size="sm"
									variant="outline"
									disabled={schedule.isPending}
									onClick={() =>
										schedule.mutate({
											id: s.id,
											action: s.paused ? "resume" : "pause",
										})
									}
								>
									{s.paused ? (
										<>
											<Play /> Resume
										</>
									) : (
										<>
											<Pause /> Pause
										</>
									)}
								</Button>
							</div>
						</div>
					))}
				</div>
			</Section>

			<Section title="Job history">
				<div className="flex flex-col gap-4">
					<div className="flex flex-wrap items-center justify-between gap-3">
						<FilterPills<StatusFilter>
							value={status}
							onChange={setStatus}
							options={[
								{ value: "all", label: "All", count: allJobs.length },
								{ value: "running", label: "Running", count: count("running") },
								{ value: "paused", label: "Paused", count: count("paused") },
								{
									value: "succeeded",
									label: "Succeeded",
									count: count("succeeded"),
								},
								{ value: "partial", label: "Partial", count: count("partial") },
								{ value: "failed", label: "Failed", count: count("failed") },
								{
									value: "cancelled",
									label: "Cancelled",
									count: count("cancelled"),
								},
							]}
						/>
						<div className="flex gap-2">
							<select
								value={type}
								onChange={(e) => setType(e.target.value as TypeFilter)}
								className="h-9 rounded-md border bg-background px-2 text-sm"
								aria-label="Job type"
							>
								<option value="all">All types</option>
								{Object.entries(JOB_TYPE_LABELS).map(([k, v]) => (
									<option key={k} value={k}>
										{v}
									</option>
								))}
							</select>
							<Input
								value={q}
								onChange={(e) => setQ(e.target.value)}
								placeholder="Search id or params…"
								className="w-52"
							/>
						</div>
					</div>

					<div className="overflow-x-auto rounded-md border">
						<table className="w-full text-sm">
							<thead className="bg-ucr-blue text-white dark:bg-ucr-gold dark:text-black text-left">
								<tr>
									<th className="px-3 py-2 font-medium">Job</th>
									<th className="px-3 py-2 font-medium">Status</th>
									<th className="px-3 py-2 font-medium">Trigger</th>
									<th className="px-3 py-2 font-medium">Started</th>
									<th className="px-3 py-2 font-medium">Duration</th>
									<th className="px-3 py-2 font-medium">Progress</th>
									<th className="px-3 py-2 font-medium text-right">Posts</th>
									<th className="px-3 py-2 font-medium text-right">Events</th>
									<th className="px-3 py-2 font-medium text-right">Errors</th>
								</tr>
							</thead>
							<tbody className="divide-y">
								{jobs.map((j) => (
									<tr key={j.id} className="hover:bg-muted/50">
										<td className="px-3 py-2.5">
											<EntityLink kind="job" id={j.id}>
												{JOB_TYPE_LABELS[j.type]}
											</EntityLink>
											<div className="font-mono text-xs text-muted-foreground">
												{j.id.slice(0, 8)}
											</div>
										</td>
										<td className="px-3 py-2.5">
											<JobStatusBadge status={j.status} />
										</td>
										<td className="px-3 py-2.5 capitalize">
											{j.trigger}
											{j.triggeredBy && (
												<div className="text-xs text-muted-foreground normal-case">
													{j.triggeredBy}
												</div>
											)}
										</td>
										<td
											className="px-3 py-2.5 whitespace-nowrap"
											title={formatDateTime(j.startedAt)}
										>
											{j.startedAt
												? timeAgo(j.startedAt)
												: timeAgo(j.createdAt)}
										</td>
										<td className="px-3 py-2.5 tabular-nums">
											{formatDuration(j.startedAt, j.finishedAt)}
										</td>
										<td className="px-3 py-2.5 w-36">
											<ProgressBar
												done={j.progress.done}
												total={j.progress.total}
											/>
											<div className="mt-1 text-xs text-muted-foreground tabular-nums">
												{j.progress.done}/{j.progress.total}
											</div>
										</td>
										<td className="px-3 py-2.5 text-right tabular-nums">
											{j.counts.postsFetched || j.counts.postsProcessed}
										</td>
										<td className="px-3 py-2.5 text-right tabular-nums">
											{j.counts.eventsCreated}
										</td>
										<td
											className={`px-3 py-2.5 text-right tabular-nums ${j.counts.errors ? "text-red-600 dark:text-red-400 font-semibold" : ""}`}
										>
											{j.counts.errors}
										</td>
									</tr>
								))}
								{jobs.length === 0 && (
									<tr>
										<td
											colSpan={9}
											className="px-3 py-10 text-center text-muted-foreground"
										>
											{jobsQuery.isLoading
												? "Loading jobs…"
												: jobsQuery.error
													? `Could not load jobs: ${errorText(jobsQuery.error)}`
													: allJobs.length === 0
														? "No jobs yet. Start one above."
														: "No jobs match these filters."}
										</td>
									</tr>
								)}
							</tbody>
						</table>
					</div>
				</div>
			</Section>
			{notice}
		</div>
	);
}
