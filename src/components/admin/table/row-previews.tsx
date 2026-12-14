import { Link } from "@tanstack/react-router";
import { ArrowRight, ArrowUpRight, Pencil } from "lucide-react";
import type { ReactNode } from "react";
import { Confidence } from "@/components/admin/detail";
import { formatDateTime, timeAgo } from "@/components/admin/shared";
import { Button } from "@/components/ui/button";
import type { Organization } from "@/data/table/organization";
import type { RawEvent } from "@/types/events";

/**
 * What a row shows when it's expanded in the Events and Organizations
 * tables: enough to check a record without leaving the list.
 */

const Field = ({ label, children }: { label: string; children: ReactNode }) => (
	<div className="min-w-0">
		<div className="text-xs text-muted-foreground">{label}</div>
		<div className="mt-0.5 break-words text-sm text-foreground">{children}</div>
	</div>
);

const Actions = ({ children }: { children: ReactNode }) => (
	<div className="flex shrink-0 gap-2 md:flex-col md:items-stretch">
		{children}
	</div>
);

// Event times are PT wall times stored with a UTC marker.
const eventWhen = (start?: string | null, end?: string | null) => {
	if (!start) return "TBD";
	const d = new Date(start);
	const date = d.toLocaleDateString("en-US", {
		timeZone: "UTC",
		weekday: "short",
		month: "short",
		day: "numeric",
	});
	const time = (x: Date) =>
		x.toLocaleTimeString("en-US", {
			timeZone: "UTC",
			hour: "numeric",
			minute: "2-digit",
		});
	return `${date}, ${time(d)}${end ? ` – ${time(new Date(end))}` : ""}`;
};

type AdminEvent = Omit<RawEvent, "confidence"> & {
	confidence?: Record<string, number>;
};

export const EventPreview = ({ event: raw }: { event: RawEvent }) => {
	const event = raw as unknown as AdminEvent;
	const c = event.confidence ?? {};
	return (
		<div className="flex flex-col gap-4 md:flex-row">
			{event.media[0] && (
				<img
					src={event.media[0]}
					alt=""
					className="h-28 w-24 shrink-0 rounded-md border bg-muted object-cover"
				/>
			)}
			<div className="flex min-w-0 flex-1 flex-col gap-3">
				<div className="grid grid-cols-2 gap-x-6 gap-y-3 lg:grid-cols-4">
					<Field label="When">
						<span className="inline-flex items-center gap-2">
							{eventWhen(event.start_time, event.end_time)}
							<Confidence score={c.start_at} />
						</span>
					</Field>
					<Field label="Location">
						<span className="inline-flex items-center gap-2">
							{event.location?.name ?? "TBD"}
							<Confidence score={c.location} />
						</span>
					</Field>
					<Field label="Organizations">
						{(event.organizations ?? [event.organization])
							.filter(Boolean)
							.map((o) => o.replace(/_/g, " "))
							.join(", ") || "—"}
					</Field>
					<Field label="Added">{formatDateTime(event.created_at)}</Field>
				</div>
				{event.description && (
					<p className="line-clamp-3 text-sm leading-relaxed text-muted-foreground">
						{event.description}
					</p>
				)}
			</div>
			<Actions>
				<Button asChild size="sm">
					<Link to="/admin/events/$id" params={{ id: event.id }}>
						Open
						<ArrowRight />
					</Link>
				</Button>
				<Button asChild size="sm" variant="outline">
					<Link
						to="/admin/events/$id"
						params={{ id: event.id }}
						search={{ edit: true }}
					>
						<Pencil />
						Edit
					</Link>
				</Button>
				{event.original_post && (
					<Button asChild size="sm" variant="ghost">
						<a
							href={event.original_post}
							target="_blank"
							rel="noopener noreferrer"
						>
							Post
							<ArrowUpRight />
						</a>
					</Button>
				)}
			</Actions>
		</div>
	);
};

const iso = (d: Date | string | null | undefined) =>
	d ? new Date(d).toISOString() : null;

export const OrgPreview = ({ org }: { org: Organization }) => (
	<div className="flex flex-col gap-4 md:flex-row">
		<img
			src={org.logoUrl ?? "/logo.svg"}
			alt=""
			className="size-12 shrink-0 rounded-full border bg-muted object-cover"
		/>
		<div className="flex min-w-0 flex-1 flex-col gap-3">
			<div className="grid grid-cols-2 gap-x-6 gap-y-3 lg:grid-cols-4">
				<Field label="Instagram">
					{org.instagramHandle ? `@${org.instagramHandle}` : "—"}
				</Field>
				<Field label="Category">
					<span className="capitalize">
						{org.category?.toLowerCase() ?? "—"}
					</span>
				</Field>
				<Field label="Posts / events">
					<span className="tabular-nums">
						{org.totalPosts ?? 0} / {org.totalEvents ?? 0}
					</span>
				</Field>
				<Field label="Last scraped">
					{org.lastScrapedAt ? timeAgo(iso(org.lastScrapedAt)) : "Never"}
				</Field>
			</div>
			{org.bio && (
				<p className="line-clamp-3 text-sm leading-relaxed text-muted-foreground">
					{org.bio}
				</p>
			)}
		</div>
		<Actions>
			<Button asChild size="sm">
				<Link to="/admin/organizations/$id" params={{ id: org.id }}>
					Open
					<ArrowRight />
				</Link>
			</Button>
			<Button asChild size="sm" variant="outline">
				<Link
					to="/admin/organizations/$id"
					params={{ id: org.id }}
					search={{ edit: true }}
				>
					<Pencil />
					Edit
				</Link>
			</Button>
			{org.profileUrl && (
				<Button asChild size="sm" variant="ghost">
					<a href={org.profileUrl} target="_blank" rel="noopener noreferrer">
						HighlanderLink
						<ArrowUpRight />
					</a>
				</Button>
			)}
		</Actions>
	</div>
);
