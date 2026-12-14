import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowUpRight, MoreHorizontal, Pencil } from "lucide-react";
import { useMemo, useState } from "react";
import { z } from "zod";
import {
	Confidence,
	DetailHeader,
	Empty,
	ExternalText,
	Mono,
	NotFound,
	Panel,
	Properties,
} from "@/components/admin/detail";
import { OrgEditForm } from "@/components/admin/edit-forms";
import {
	FilterPills,
	formatDateTime,
	OrgStatusBadge,
	timeAgo,
	useMockNotice,
} from "@/components/admin/shared";
import loading from "@/components/loading";
import { Button } from "@/components/ui/button";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
	Sheet,
	SheetContent,
	SheetDescription,
	SheetHeader,
	SheetTitle,
} from "@/components/ui/sheet";
import { getOrganizationEvents } from "@/fn/events";
import { getOrganizationById } from "@/fn/organization";
import type { RawEvent } from "@/types/events";

const searchSchema = z.object({
	edit: z.boolean().optional(),
});

export const Route = createFileRoute("/admin/organizations/$id")({
	component: RouteComponent,
	validateSearch: searchSchema,
	loader: async ({ params, context }) => {
		const { id } = params;

		await Promise.all([
			context.queryClient.prefetchQuery({
				queryKey: ["organization", id],
				queryFn: () => getOrganizationById({ data: { id } }),
			}),
			context.queryClient.prefetchQuery({
				queryKey: ["organization-events", id],
				queryFn: () => getOrganizationEvents({ data: { organizationId: id } }),
			}),
		]);
	},
	pendingComponent: loading,
});

// Event times are PT wall times stored with a UTC marker.
const nowPT = () => {
	const pt = new Date().toLocaleString("en-US", {
		timeZone: "America/Los_Angeles",
	});
	return new Date(`${pt} UTC`);
};
const fmt = (iso: string, opts: Intl.DateTimeFormatOptions) =>
	new Date(iso).toLocaleString("en-US", { timeZone: "UTC", ...opts });

const toIso = (d: Date | string | null | undefined) =>
	d ? new Date(d).toISOString() : null;

/** Exact time, with "3d ago" beside it. */
const When = ({ at }: { at: Date | string | null | undefined }) => {
	const iso = toIso(at);
	if (!iso) return <Empty />;
	return (
		<span className="flex flex-wrap gap-x-2">
			{formatDateTime(iso)}
			<span className="text-muted-foreground">{timeAgo(iso)}</span>
		</span>
	);
};

type Tab = "upcoming" | "past" | "tbd";

function RouteComponent() {
	const { id } = Route.useParams();
	const { edit } = Route.useSearch();
	const [editing, setEditing] = useState(edit ?? false);
	const [tab, setTab] = useState<Tab>("upcoming");
	const [notice, notify] = useMockNotice();

	const { data: organization } = useSuspenseQuery({
		queryKey: ["organization", id],
		queryFn: () => getOrganizationById({ data: { id } }),
		gcTime: 5 * 60_000,
	});

	const { data: events } = useSuspenseQuery({
		queryKey: ["organization-events", id],
		queryFn: () => getOrganizationEvents({ data: { organizationId: id } }),
		gcTime: 5 * 60_000,
	});

	const groups = useMemo(() => {
		const now = nowPT();
		const g: Record<Tab, RawEvent[]> = { upcoming: [], past: [], tbd: [] };
		for (const e of events) {
			if (!e.start_time) g.tbd.push(e);
			else if (new Date(e.start_time) >= now) g.upcoming.push(e);
			else g.past.push(e);
		}
		const byStart = (a: RawEvent, b: RawEvent) =>
			(a.start_time ?? "").localeCompare(b.start_time ?? "");
		g.upcoming.sort(byStart);
		g.past.sort((a, b) => byStart(b, a));
		return g;
	}, [events]);

	if (!organization) {
		return (
			<NotFound
				what="Organization"
				back={{ to: "/admin/organizations", label: "Organizations" }}
			/>
		);
	}

	const handle = organization.instagramHandle;
	const socials = Object.entries(organization.socials ?? {}).filter(
		([, url]) => typeof url === "string" && url,
	) as [string, string][];
	const rows = groups[tab];

	return (
		<div className="mx-auto flex w-full max-w-6xl flex-col gap-6 p-4 md:p-6">
			<DetailHeader
				back={{ to: "/admin/organizations", label: "Organizations" }}
				leading={
					<img
						src={organization.logoUrl ?? "/logo.svg"}
						alt=""
						className="size-12 shrink-0 rounded-full border bg-muted object-cover"
					/>
				}
				title={organization.name}
				badges={<OrgStatusBadge status={organization.status} />}
				subtitle={
					<>
						{organization.category && (
							<span className="capitalize">
								{organization.category.toLowerCase()}
							</span>
						)}
						{organization.category && handle && <span aria-hidden>·</span>}
						{handle && <span>@{handle}</span>}
					</>
				}
				actions={
					<>
						{organization.profileUrl && (
							<Button asChild variant="outline" size="sm">
								<a
									href={organization.profileUrl}
									target="_blank"
									rel="noopener noreferrer"
								>
									HighlanderLink
									<ArrowUpRight />
								</a>
							</Button>
						)}
						<Button size="sm" onClick={() => setEditing(true)}>
							<Pencil />
							Edit
						</Button>
						<DropdownMenu>
							<DropdownMenuTrigger asChild>
								<Button variant="outline" size="icon-sm" aria-label="More">
									<MoreHorizontal />
								</Button>
							</DropdownMenuTrigger>
							<DropdownMenuContent align="end">
								{handle && (
									<DropdownMenuItem asChild>
										<a
											href={`https://instagram.com/${handle}`}
											target="_blank"
											rel="noopener noreferrer"
										>
											Open Instagram
										</a>
									</DropdownMenuItem>
								)}
								<DropdownMenuItem
									onSelect={() =>
										notify(
											`updateOrganization ${JSON.stringify({ id: organization.id, status: -1 })}`,
										)
									}
									className="text-destructive focus:text-destructive"
								>
									Deactivate
								</DropdownMenuItem>
							</DropdownMenuContent>
						</DropdownMenu>
					</>
				}
			/>

			<div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
				<div className="flex min-w-0 flex-col gap-6">
					<Panel title="About">
						{organization.bio ? (
							<p className="whitespace-pre-wrap text-sm leading-relaxed text-foreground">
								{organization.bio}
							</p>
						) : (
							<Empty>No description yet.</Empty>
						)}
					</Panel>

					<Panel
						title="Events"
						flush
						actions={
							<FilterPills<Tab>
								value={tab}
								onChange={setTab}
								options={[
									{
										value: "upcoming",
										label: "Upcoming",
										count: groups.upcoming.length,
									},
									{ value: "past", label: "Past", count: groups.past.length },
									...(groups.tbd.length > 0
										? [
												{
													value: "tbd" as const,
													label: "No date",
													count: groups.tbd.length,
												},
											]
										: []),
								]}
							/>
						}
					>
						{rows.length === 0 ? (
							<p className="px-4 py-6 text-sm text-muted-foreground">
								{tab === "upcoming"
									? "No upcoming events."
									: tab === "past"
										? "No past events."
										: "Nothing here."}
							</p>
						) : (
							<table className="w-full text-sm">
								<thead>
									<tr className="border-b text-left text-xs text-muted-foreground">
										<th className="px-4 py-2 font-medium">Date</th>
										<th className="px-4 py-2 font-medium">Event</th>
										<th className="hidden px-4 py-2 font-medium md:table-cell">
											Location
										</th>
									</tr>
								</thead>
								<tbody className="divide-y">
									{rows.map((e) => (
										<tr key={e.id} className="hover:bg-muted/50">
											<td className="whitespace-nowrap px-4 py-2.5 tabular-nums text-muted-foreground">
												{e.start_time ? (
													<>
														{fmt(e.start_time, {
															month: "short",
															day: "numeric",
														})}
														<span className="ml-2">
															{fmt(e.start_time, {
																hour: "numeric",
																minute: "2-digit",
															})}
														</span>
													</>
												) : (
													"TBD"
												)}
											</td>
											<td className="px-4 py-2.5">
												<Link
													to="/admin/events/$id"
													params={{ id: e.id }}
													className="font-medium text-foreground underline-offset-4 hover:underline"
												>
													{e.title || "Untitled"}
												</Link>
											</td>
											<td className="hidden px-4 py-2.5 text-muted-foreground md:table-cell">
												{e.location?.name ?? "—"}
											</td>
										</tr>
									))}
								</tbody>
							</table>
						)}
					</Panel>
				</div>

				<div className="flex flex-col gap-6">
					<Panel title="Details" flush>
						<Properties
							items={[
								[
									"Status",
									<OrgStatusBadge key="s" status={organization.status} />,
								],
								[
									"Source",
									<span key="src" className="capitalize">
										{organization.source || "manual"}
									</span>,
								],
								[
									"Confidence",
									organization.confidence != null ? (
										<Confidence key="v6" score={organization.confidence} />
									) : null,
								],
								[
									"Instagram",
									handle ? (
										<ExternalText
											key="v7"
											href={`https://instagram.com/${handle}`}
										>
											@{handle}
										</ExternalText>
									) : null,
								],
								...socials
									.filter(([platform]) => platform !== "instagram")
									.map(
										([platform, url]) =>
											[
												platform.charAt(0).toUpperCase() + platform.slice(1),
												<ExternalText key={platform} href={url}>
													{url.replace(/^https?:\/\/(www\.)?/, "")}
												</ExternalText>,
											] as [string, React.ReactNode],
									),
								["ID", <Mono key="id">{organization.id}</Mono>],
							]}
						/>
					</Panel>

					<Panel title="Activity" flush>
						<Properties
							items={[
								["Posts", organization.totalPosts ?? 0],
								["Events", organization.totalEvents ?? 0],
								["Last post", <When key="lp" at={organization.lastPostAt} />],
								[
									"Last scraped",
									<When key="ls" at={organization.lastScrapedAt} />,
								],
								["Discovered", <When key="d" at={organization.discoveredAt} />],
								["Created", <When key="c" at={organization.createdAt} />],
								["Updated", <When key="u" at={organization.updatedAt} />],
							]}
						/>
					</Panel>
				</div>
			</div>

			<Sheet open={editing} onOpenChange={setEditing}>
				<SheetContent className="w-full overflow-y-auto sm:max-w-lg">
					<SheetHeader>
						<SheetTitle>Edit organization</SheetTitle>
						<SheetDescription>
							Saving isn't wired up yet. Save shows the request it will send.
						</SheetDescription>
					</SheetHeader>
					<div className="px-4 pb-6">
						<OrgEditForm
							org={organization}
							onCancel={() => setEditing(false)}
						/>
					</div>
				</SheetContent>
			</Sheet>
			{notice}
		</div>
	);
}
