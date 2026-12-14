import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowUpRight, Pencil } from "lucide-react";
import { useState } from "react";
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
import { EventEditForm } from "@/components/admin/edit-forms";
import { formatDateTime, ToneBadge } from "@/components/admin/shared";
import loading from "@/components/loading";
import { Button } from "@/components/ui/button";
import {
	Sheet,
	SheetContent,
	SheetDescription,
	SheetHeader,
	SheetTitle,
} from "@/components/ui/sheet";
import { getEventById } from "@/fn/events";
import { cn } from "@/lib/utils";
import type { RawEvent } from "@/types/events";

const searchSchema = z.object({
	edit: z.boolean().optional(),
});

export const Route = createFileRoute("/admin/events/$id")({
	component: RouteComponent,
	validateSearch: searchSchema,
	loader: async ({ params, context }) => {
		const { id } = params;

		await context.queryClient.prefetchQuery({
			queryKey: ["event", id],
			queryFn: () => getEventById({ data: { id } }),
		});
	},
	pendingComponent: loading,
});

/** Admin-only fields the mapper passes through untyped. */
type AdminEvent = Omit<RawEvent, "confidence"> & {
	confidence?: Record<string, number>;
	evidence?: Record<string, unknown>;
};

// Event times are PT wall times stored with a UTC marker, so format in UTC.
const eventDate = (iso: string) =>
	new Date(iso).toLocaleDateString("en-US", {
		timeZone: "UTC",
		weekday: "short",
		month: "short",
		day: "numeric",
		year: "numeric",
	});
const eventTime = (iso: string) =>
	new Date(iso).toLocaleTimeString("en-US", {
		timeZone: "UTC",
		hour: "numeric",
		minute: "2-digit",
	});

const nowPT = () => {
	const pt = new Date().toLocaleString("en-US", {
		timeZone: "America/Los_Angeles",
	});
	return new Date(`${pt} UTC`);
};

const prettyKey = (k: string) =>
	k.replace(/_/g, " ").replace(/^\w/, (c) => c.toUpperCase());

function RouteComponent() {
	const { id } = Route.useParams();
	const { edit } = Route.useSearch();
	const [editing, setEditing] = useState(edit ?? false);
	const [imageIndex, setImageIndex] = useState(0);

	const { data } = useSuspenseQuery({
		queryKey: ["event", id],
		queryFn: () => getEventById({ data: { id } }),
	});
	const event = data as unknown as AdminEvent | null;

	if (!event) {
		return (
			<NotFound what="Event" back={{ to: "/admin/events", label: "Events" }} />
		);
	}

	const confidence = event.confidence ?? {};
	const evidence = Object.entries(event.evidence ?? {});
	const orgs = (event.organizationIds ?? []).map((orgId, i) => ({
		id: orgId,
		name: (event.organizations?.[i] ?? orgId).replace(/_/g, " "),
	}));
	const start = event.start_time ? new Date(event.start_time) : null;
	const isPast = start ? start < nowPT() : false;

	const orgLinks =
		orgs.length > 0 ? (
			<span className="flex flex-wrap gap-x-1.5">
				{orgs.map((o, i) => (
					<span key={o.id}>
						<Link
							to="/admin/organizations/$id"
							params={{ id: o.id }}
							className="text-foreground underline-offset-4 hover:underline"
						>
							{o.name}
						</Link>
						{i < orgs.length - 1 && ","}
					</span>
				))}
			</span>
		) : (
			<Empty />
		);

	return (
		<div className="mx-auto flex w-full max-w-6xl flex-col gap-6 p-4 md:p-6">
			<DetailHeader
				back={{ to: "/admin/events", label: "Events" }}
				title={event.title || "Untitled event"}
				badges={
					start ? (
						<ToneBadge t={isPast ? "gray" : "green"}>
							{isPast ? "Past" : "Upcoming"}
						</ToneBadge>
					) : (
						<ToneBadge t="amber">Date TBD</ToneBadge>
					)
				}
				subtitle={
					<>
						{orgLinks}
						{start && (
							<>
								<span aria-hidden>·</span>
								<span>
									{eventDate(event.start_time as string)},{" "}
									{eventTime(event.start_time as string)}
								</span>
							</>
						)}
					</>
				}
				actions={
					<>
						{event.original_post && (
							<Button asChild variant="outline" size="sm">
								<a
									href={event.original_post}
									target="_blank"
									rel="noopener noreferrer"
								>
									{event.source === "instagram" ? "Instagram" : "Source"}
									<ArrowUpRight />
								</a>
							</Button>
						)}
						<Button size="sm" onClick={() => setEditing(true)}>
							<Pencil />
							Edit
						</Button>
					</>
				}
			/>

			<div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
				<div className="flex min-w-0 flex-col gap-6">
					<Panel title="Details" flush>
						<Properties
							items={[
								[
									"Date",
									start ? (
										<span
											key="v1"
											className="flex flex-wrap items-center gap-3"
										>
											{eventDate(event.start_time as string)}
											<Confidence score={confidence.start_at} />
										</span>
									) : (
										<Empty key="v2">TBD</Empty>
									),
								],
								[
									"Time",
									start ? (
										<span key="v3">
											{eventTime(event.start_time as string)}
											{event.end_time && ` – ${eventTime(event.end_time)}`}
										</span>
									) : (
										<Empty key="v4">TBD</Empty>
									),
								],
								[
									"Location",
									<span key="loc" className="flex flex-wrap items-center gap-3">
										{event.location?.name ?? <Empty>TBD</Empty>}
										<Confidence score={confidence.location} />
									</span>,
								],
								["Organizations", orgLinks],
							]}
						/>
					</Panel>

					<Panel
						title="Description"
						actions={<Confidence score={confidence.description} />}
					>
						{event.description ? (
							<p className="whitespace-pre-wrap text-sm leading-relaxed text-foreground">
								{event.description}
							</p>
						) : (
							<Empty>No description.</Empty>
						)}
					</Panel>

					<Panel title="Extraction evidence" flush>
						{evidence.length === 0 ? (
							<p className="px-4 py-6 text-sm text-muted-foreground">
								The LLM didn't record evidence for this event.
							</p>
						) : (
							<div className="divide-y">
								{evidence.map(([key, value]) => (
									<div
										key={key}
										className="grid gap-1 px-4 py-3 text-sm sm:grid-cols-[8rem_1fr_auto] sm:gap-3"
									>
										<div className="text-muted-foreground">
											{prettyKey(key)}
										</div>
										<div className="min-w-0 text-foreground">
											{typeof value === "string" ? (
												value
											) : (
												<pre className="whitespace-pre-wrap break-words font-mono text-xs text-muted-foreground">
													{JSON.stringify(value, null, 2)}
												</pre>
											)}
										</div>
										<Confidence score={confidence[key]} />
									</div>
								))}
							</div>
						)}
					</Panel>
				</div>

				<div className="flex flex-col gap-6">
					<Panel
						title="Flyer"
						flush
						actions={
							event.media.length > 1 && (
								<span className="text-xs tabular-nums text-muted-foreground">
									{imageIndex + 1} / {event.media.length}
								</span>
							)
						}
					>
						{event.media.length === 0 ? (
							<p className="px-4 py-6 text-sm text-muted-foreground">
								No images.
							</p>
						) : (
							<div className="flex flex-col gap-3 p-3">
								<a
									href={event.media[imageIndex]}
									target="_blank"
									rel="noopener noreferrer"
									className="flex aspect-[4/5] items-center justify-center overflow-hidden rounded-md bg-muted"
								>
									<img
										src={event.media[imageIndex]}
										alt={`${event.title} flyer ${imageIndex + 1}`}
										className="max-h-full max-w-full object-contain"
									/>
								</a>
								{event.media.length > 1 && (
									<div className="flex gap-2 overflow-x-auto">
										{event.media.map((url, i) => (
											<button
												key={url}
												type="button"
												onClick={() => setImageIndex(i)}
												aria-label={`Show image ${i + 1}`}
												className={cn(
													"size-12 shrink-0 overflow-hidden rounded border bg-muted transition-opacity",
													i === imageIndex
														? "ring-2 ring-foreground ring-offset-1 ring-offset-background"
														: "opacity-60 hover:opacity-100",
												)}
											>
												<img
													src={url}
													alt=""
													className="size-full object-cover"
												/>
											</button>
										))}
									</div>
								)}
							</div>
						)}
					</Panel>

					<Panel title="Metadata" flush>
						<Properties
							items={[
								["ID", <Mono key="id">{event.id}</Mono>],
								[
									"Source",
									event.original_post ? (
										<ExternalText key="v5" href={event.original_post}>
											{event.original_post.replace(/^https?:\/\/(www\.)?/, "")}
										</ExternalText>
									) : null,
								],
								["Images", event.media.length],
								["Created", formatDateTime(event.created_at)],
							]}
						/>
					</Panel>
				</div>
			</div>

			<Sheet open={editing} onOpenChange={setEditing}>
				<SheetContent className="w-full overflow-y-auto sm:max-w-lg">
					<SheetHeader>
						<SheetTitle>Edit event</SheetTitle>
						<SheetDescription>
							Saving isn't wired up yet. Save shows the request it will send.
						</SheetDescription>
					</SheetHeader>
					<div className="px-4 pb-6">
						<EventEditForm
							event={event as unknown as RawEvent}
							onCancel={() => setEditing(false)}
						/>
					</div>
				</SheetContent>
			</Sheet>
		</div>
	);
}
