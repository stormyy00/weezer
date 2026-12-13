import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { CheckCheck } from "lucide-react";
import { useMemo, useState } from "react";
import { z } from "zod";
import { EntityLink } from "@/components/admin/entity-link";
import {
	errorText,
	FilterPills,
	formatDateTime,
	KeyValue,
	PageHeader,
	Section,
	SeverityBadge,
	SeverityDot,
	timeAgo,
	useNotice,
} from "@/components/admin/shared";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
	Sheet,
	SheetContent,
	SheetDescription,
	SheetHeader,
	SheetTitle,
} from "@/components/ui/sheet";
import {
	ALERT_KIND_LABELS,
	type Alert,
	type AlertKind,
	type AlertSeverity,
	JOB_TYPE_LABELS,
} from "@/data/mock/admin";
import {
	getAdminAlerts,
	getAdminJob,
	getNotificationRules,
	markAlertsRead,
	setNotificationRule,
} from "@/fn/jobs";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/admin/alerts")({
	component: RouteComponent,
	validateSearch: z.object({ id: z.string().optional() }),
});

/** Alert kinds the scraper creates today; each can be muted in the bell. */
const RULE_KINDS: AlertKind[] = [
	"job_failed",
	"job_blocked",
	"rate_limited",
	"job_partial",
	"job_succeeded",
];

type Filter = "all" | "unread" | AlertSeverity;

function RouteComponent() {
	const { id } = Route.useSearch();
	const navigate = useNavigate({ from: "/admin/alerts" });
	const [filter, setFilter] = useState<Filter>("all");
	const [notice, notify] = useNotice();
	const qc = useQueryClient();

	const alertsQuery = useQuery({
		queryKey: ["admin-alerts"],
		queryFn: () => getAdminAlerts({ data: {} }),
		refetchInterval: 15_000,
	});
	const alerts = alertsQuery.data ?? [];
	const rulesQuery = useQuery({
		queryKey: ["admin-alert-rules"],
		queryFn: () => getNotificationRules(),
	});
	const muted = new Set(
		(rulesQuery.data ?? []).filter((r) => !r.inApp).map((r) => r.kind),
	);

	const markRead = useMutation({
		mutationFn: (ids?: string[]) => markAlertsRead({ data: { ids } }),
		onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-alerts"] }),
		onError: (e) => notify(errorText(e), true),
	});
	const setRule = useMutation({
		mutationFn: (v: { kind: string; inApp: boolean }) =>
			setNotificationRule({ data: v }),
		onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-alert-rules"] }),
		onError: (e) => notify(errorText(e), true),
	});

	const shown = useMemo(
		() =>
			alerts.filter((a) =>
				filter === "all"
					? true
					: filter === "unread"
						? !a.read
						: a.severity === filter,
			),
		[alerts, filter],
	);
	const selected = alerts.find((a) => a.id === id);
	const unread = alerts.filter((a) => !a.read).length;

	const open = (a: Alert) => {
		if (!a.read) markRead.mutate([a.id]);
		navigate({ search: { id: a.id } });
	};

	return (
		<div className="flex flex-col gap-6 p-4 md:p-6">
			<PageHeader
				title="Alerts"
				description="What the scraper told you about: jobs that finished or failed, and Instagram rate limits."
				actions={
					<Button
						variant="outline"
						size="sm"
						disabled={unread === 0}
						onClick={() => markRead.mutate(undefined)}
					>
						<CheckCheck /> Mark all read
					</Button>
				}
			/>

			<div className="grid gap-6 xl:grid-cols-3">
				<Section
					title="Feed"
					className="xl:col-span-2"
					actions={
						<FilterPills<Filter>
							value={filter}
							onChange={setFilter}
							options={[
								{ value: "all", label: "All", count: alerts.length },
								{ value: "unread", label: "Unread", count: unread },
								{ value: "error", label: "Errors" },
								{ value: "warning", label: "Warnings" },
								{ value: "success", label: "Success" },
								{ value: "info", label: "Info" },
							]}
						/>
					}
				>
					<div className="divide-y">
						{shown.map((a) => (
							<button
								key={a.id}
								type="button"
								onClick={() => open(a)}
								className={cn(
									"flex w-full gap-3 px-2 py-3 text-left hover:bg-muted/60 rounded-md",
									!a.read && "bg-ucr-blue/5 dark:bg-ucr-gold/5",
								)}
							>
								<SeverityDot severity={a.severity} />
								<div className="min-w-0 flex-1 -mt-1">
									<div className="flex flex-wrap items-center justify-between gap-2">
										<span className={cn("text-sm", !a.read && "font-semibold")}>
											{a.title}
										</span>
										<span className="text-xs text-muted-foreground">
											{timeAgo(a.at)}
										</span>
									</div>
									<p className="text-sm text-muted-foreground">{a.message}</p>
									<div className="mt-1 text-xs text-muted-foreground">
										{ALERT_KIND_LABELS[a.kind] ?? a.kind}
									</div>
								</div>
							</button>
						))}
						{shown.length === 0 && (
							<p className="py-10 text-center text-sm text-muted-foreground">
								{alertsQuery.isLoading
									? "Loading alerts…"
									: alertsQuery.error
										? `Could not load alerts: ${errorText(alertsQuery.error)}`
										: "No alerts here."}
							</p>
						)}
					</div>
				</Section>

				<Section title="Notification rules">
					<p className="mb-3 text-xs text-muted-foreground">
						Choose which alerts show in this feed and the bell. Changes save
						right away and apply to new alerts.
					</p>
					<div className="divide-y">
						{RULE_KINDS.map((kind) => (
							<div
								key={kind}
								className="flex items-center justify-between gap-3 py-2 text-sm"
							>
								<span>{ALERT_KIND_LABELS[kind]}</span>
								<Checkbox
									checked={!muted.has(kind)}
									disabled={rulesQuery.isLoading || setRule.isPending}
									onCheckedChange={(v) =>
										setRule.mutate({ kind, inApp: v === true })
									}
									aria-label={`Show ${ALERT_KIND_LABELS[kind]} alerts`}
								/>
							</div>
						))}
					</div>
				</Section>
			</div>

			<Sheet
				open={!!selected}
				onOpenChange={(o) => !o && navigate({ search: {} })}
			>
				<SheetContent className="sm:max-w-lg overflow-y-auto">
					{selected && <AlertDetail alert={selected} />}
				</SheetContent>
			</Sheet>
			{notice}
		</div>
	);
}

const AlertDetail = ({ alert: a }: { alert: Alert }) => {
	const jobQuery = useQuery({
		queryKey: ["admin-job", a.links.jobId],
		queryFn: () => getAdminJob({ data: { id: a.links.jobId as string } }),
		enabled: !!a.links.jobId,
	});
	const job = jobQuery.data?.job;
	return (
		<>
			<SheetHeader>
				<div className="flex items-center gap-2">
					<SeverityBadge severity={a.severity} />
					<span className="text-xs text-muted-foreground">
						{ALERT_KIND_LABELS[a.kind] ?? a.kind}
					</span>
				</div>
				<SheetTitle className="text-lg">{a.title}</SheetTitle>
				<SheetDescription>{a.message}</SheetDescription>
			</SheetHeader>
			<div className="flex flex-col gap-6 px-4 pb-6">
				<KeyValue
					rows={{
						When: formatDateTime(a.at),
						"Alert id": <span className="font-mono">{a.id}</span>,
					}}
				/>
				<div className="flex flex-col gap-2">
					<div className="text-sm font-semibold">Related</div>
					<div className="flex flex-col gap-1.5 text-sm">
						{a.links.jobId && (
							<EntityLink kind="job" id={a.links.jobId} icon>
								{job
									? `${JOB_TYPE_LABELS[job.type]} (${job.id.slice(0, 8)})`
									: a.links.jobId}
							</EntityLink>
						)}
						{a.links.eventId && (
							<EntityLink kind="event" id={a.links.eventId} icon>
								Event {a.links.eventId}
							</EntityLink>
						)}
						{a.links.orgId && (
							<EntityLink kind="organization" id={a.links.orgId} icon>
								Organization {a.links.orgId}
							</EntityLink>
						)}
						{a.links.rawPostId && (
							<EntityLink kind="raw_post" id={a.links.rawPostId} icon>
								Raw post {a.links.rawPostId}
							</EntityLink>
						)}
						{a.links.feedbackId && (
							<a
								href={`/admin/messages?id=${a.links.feedbackId}`}
								className="text-ucr-blue dark:text-ucr-yellow hover:underline font-medium"
							>
								Message {a.links.feedbackId}
							</a>
						)}
					</div>
				</div>
				{job && (
					<div className="rounded-lg border p-3 text-sm">
						<div className="font-semibold mb-2">Job snapshot</div>
						<KeyValue
							rows={{
								Status: job.status,
								Posts: job.counts.postsFetched || job.counts.postsProcessed,
								"Events created": job.counts.eventsCreated,
								Errors: job.counts.errors,
							}}
						/>
						{job.errorSummary && (
							<p className="mt-2 font-mono text-xs text-muted-foreground">
								{job.errorSummary}
							</p>
						)}
					</div>
				)}
			</div>
		</>
	);
};
