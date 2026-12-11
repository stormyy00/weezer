import { useMemo, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { z } from "zod";
import { CheckCheck, Mail, MessageSquare, Bell } from "lucide-react";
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
	FilterPills,
	KeyValue,
	MockBanner,
	PageHeader,
	Section,
	SeverityBadge,
	SeverityDot,
	formatDateTime,
	timeAgo,
	useMockNotice,
} from "@/components/admin/shared";
import { EntityLink } from "@/components/admin/entity-link";
import {
	ALERT_KIND_LABELS,
	MOCK_ALERTS,
	MOCK_NOTIFICATION_RULES,
	getMockJob,
	JOB_TYPE_LABELS,
	type Alert,
	type AlertChannel,
	type AlertSeverity,
} from "@/data/mock/admin";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/admin/alerts")({
	component: RouteComponent,
	validateSearch: z.object({ id: z.string().optional() }),
});

const channelIcon: Record<AlertChannel, typeof Bell> = {
	in_app: Bell,
	discord: MessageSquare,
	email: Mail,
};

const channelLabel: Record<AlertChannel, string> = {
	in_app: "In app",
	discord: "Discord",
	email: "Email",
};

type Filter = "all" | "unread" | AlertSeverity;

function RouteComponent() {
	const { id } = Route.useSearch();
	const navigate = useNavigate({ from: "/admin/alerts" });
	const [filter, setFilter] = useState<Filter>("all");
	const [alerts, setAlerts] = useState<Alert[]>(MOCK_ALERTS);
	const [rules, setRules] = useState(MOCK_NOTIFICATION_RULES);
	const [notice, notify] = useMockNotice();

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
		setAlerts((xs) =>
			xs.map((x) => (x.id === a.id ? { ...x, read: true } : x)),
		);
		navigate({ search: { id: a.id } });
	};

	return (
		<div className="flex flex-col gap-6 p-4 md:p-6">
			<PageHeader
				title="Alerts"
				description="Everything the scraper and site told you about: jobs that ran or failed, rate limits, new orgs, and messages."
				actions={
					<Button
						variant="outline"
						size="sm"
						disabled={unread === 0}
						onClick={() => {
							setAlerts((xs) => xs.map((x) => ({ ...x, read: true })));
							notify("POST /api/alerts/mark-all-read");
						}}
					>
						<CheckCheck /> Mark all read
					</Button>
				}
			/>
			<MockBanner note="Alerts and notification rules are mock data; read state resets on reload." />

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
									<div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
										<span>{ALERT_KIND_LABELS[a.kind]}</span>
										<span>·</span>
										{a.channels.map((c) => {
											const Icon = channelIcon[c];
											return (
												<span
													key={c}
													className="inline-flex items-center gap-1"
													title={`Sent via ${channelLabel[c]}`}
												>
													<Icon className="size-3" /> {channelLabel[c]}
												</span>
											);
										})}
									</div>
								</div>
							</button>
						))}
						{shown.length === 0 && (
							<p className="py-10 text-center text-sm text-muted-foreground">
								No alerts here.
							</p>
						)}
					</div>
				</Section>

				<Section title="Notification rules">
					<p className="mb-3 text-xs text-muted-foreground">
						Choose which events notify you and where. In-app alerts always show
						in this feed and the bell.
					</p>
					<table className="w-full text-sm">
						<thead className="text-xs uppercase text-muted-foreground">
							<tr>
								<th className="pb-2 text-left font-medium">Event</th>
								{(["in_app", "discord", "email"] as const).map((c) => (
									<th key={c} className="pb-2 font-medium">
										{channelLabel[c]}
									</th>
								))}
							</tr>
						</thead>
						<tbody className="divide-y">
							{rules.map((r, idx) => (
								<tr key={r.kind}>
									<td className="py-2">{ALERT_KIND_LABELS[r.kind]}</td>
									{(["in_app", "discord", "email"] as const).map((c) => (
										<td key={c} className="py-2 text-center">
											<Checkbox
												checked={r.enabled && r.channels.includes(c)}
												onCheckedChange={(v) =>
													setRules((rs) =>
														rs.map((x, i) =>
															i !== idx
																? x
																: {
																		...x,
																		enabled: true,
																		channels: v
																			? [...x.channels, c]
																			: x.channels.filter((y) => y !== c),
																	},
														),
													)
												}
												aria-label={`${ALERT_KIND_LABELS[r.kind]} via ${channelLabel[c]}`}
											/>
										</td>
									))}
								</tr>
							))}
						</tbody>
					</table>
					<Button
						size="sm"
						className="mt-4 w-full"
						variant="outline"
						onClick={() =>
							notify(`PUT /api/alerts/rules ${JSON.stringify(rules)}`)
						}
					>
						Save rules
					</Button>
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
	const job = a.links.jobId ? getMockJob(a.links.jobId) : undefined;
	return (
		<>
			<SheetHeader>
				<div className="flex items-center gap-2">
					<SeverityBadge severity={a.severity} />
					<span className="text-xs text-muted-foreground">
						{ALERT_KIND_LABELS[a.kind]}
					</span>
				</div>
				<SheetTitle className="text-lg">{a.title}</SheetTitle>
				<SheetDescription>{a.message}</SheetDescription>
			</SheetHeader>
			<div className="flex flex-col gap-6 px-4 pb-6">
				<KeyValue
					rows={[
						["When", formatDateTime(a.at)],
						["Sent via", a.channels.map((c) => channelLabel[c]).join(", ")],
						["Alert id", <span className="font-mono">{a.id}</span>],
					]}
				/>
				<div className="flex flex-col gap-2">
					<div className="text-sm font-semibold">Related</div>
					<div className="flex flex-col gap-1.5 text-sm">
						{a.links.jobId && (
							<EntityLink kind="job" id={a.links.jobId} icon>
								{job
									? `${JOB_TYPE_LABELS[job.type]} (${job.id})`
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
							rows={[
								["Status", job.status],
								["Posts", job.counts.postsFetched || job.counts.postsProcessed],
								["Events created", job.counts.eventsCreated],
								["Errors", job.counts.errors],
							]}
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
