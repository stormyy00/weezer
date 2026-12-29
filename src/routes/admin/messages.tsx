import {
	keepPreviousData,
	useInfiniteQuery,
	useMutation,
	useQuery,
	useQueryClient,
} from "@tanstack/react-query";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Archive, CheckCircle2, Mail, RotateCcw } from "lucide-react";
import { useState } from "react";
import { z } from "zod";
import {
	errorText,
	FeedbackStatusBadge,
	FilterPills,
	formatDateTime,
	KeyValue,
	PageHeader,
	timeAgo,
	useNotice,
} from "@/components/admin/shared";
import { Button } from "@/components/ui/button";
import {
	FEEDBACK_CATEGORIES,
	type FeedbackMessage,
	type FeedbackStatus,
	getFeedback,
	getFeedbackById,
	getFeedbackCounts,
	setFeedbackStatus,
} from "@/fn/feedback";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/admin/messages")({
	component: RouteComponent,
	validateSearch: z.object({ id: z.uuid().optional().catch(undefined) }),
});

type Filter = "open" | "all" | FeedbackStatus;
type Category = "all" | (typeof FEEDBACK_CATEGORIES)[number];

const STATUS_DONE: Record<FeedbackStatus, string> = {
	pending: "Moved back to pending",
	in_progress: "Marked in progress",
	resolved: "Resolved",
	archived: "Archived",
};

/** Opens the admin's own mail app with the message quoted. */
const replyHref = (m: FeedbackMessage) =>
	`mailto:${encodeURIComponent(m.email ?? "")}?subject=${encodeURIComponent(
		`Re: your ${m.category.toLowerCase()} on UCR Events`,
	)}&body=${encodeURIComponent(
		`\n\n${m.message
			.split("\n")
			.map((l) => `> ${l}`)
			.join("\n")}`,
	)}`;

function RouteComponent() {
	const { id } = Route.useSearch();
	const navigate = useNavigate({ from: "/admin/messages" });
	const qc = useQueryClient();
	const [filter, setFilter] = useState<Filter>("open");
	const [category, setCategory] = useState<Category>("all");
	const [notice, notify] = useNotice();

	const list = useInfiniteQuery({
		queryKey: ["admin-feedback", filter, category],
		queryFn: ({ pageParam }) =>
			getFeedback({ data: { status: filter, category, offset: pageParam } }),
		initialPageParam: 0,
		getNextPageParam: (last) => last.nextOffset,
		placeholderData: keepPreviousData,
	});
	const shown = list.data?.pages.flatMap((p) => p.messages) ?? [];
	const counts = useQuery({
		queryKey: ["admin-feedback-counts"],
		queryFn: () => getFeedbackCounts(),
	}).data;

	// A linked message may not be in the current list (other filter, older page)
	const inList = shown.find((m) => m.id === id);
	const linked = useQuery({
		queryKey: ["admin-feedback-message", id],
		queryFn: () => getFeedbackById({ data: { id: id ?? "" } }),
		enabled: Boolean(id) && !inList && !list.isPending,
	});
	const selected = id ? (inList ?? linked.data ?? null) : (shown[0] ?? null);

	const update = useMutation({
		mutationFn: (v: { id: string; status: FeedbackStatus }) =>
			setFeedbackStatus({ data: v }),
		onSuccess: (message, { id: messageId, status }) => {
			if (!message) {
				notify("That message no longer exists", true);
			} else {
				// Keep it open even when its new status takes it out of this list
				qc.setQueryData(["admin-feedback-message", messageId], message);
				navigate({ search: { id: messageId }, replace: true });
				notify(STATUS_DONE[status]);
			}
			qc.invalidateQueries({ queryKey: ["admin-feedback"] });
			qc.invalidateQueries({ queryKey: ["admin-feedback-counts"] });
		},
		onError: (e) => notify(errorText(e), true),
	});
	const setStatus = (m: FeedbackMessage, status: FeedbackStatus) =>
		update.mutate({ id: m.id, status });

	return (
		<div className="flex flex-col gap-6 p-4 md:p-6">
			<PageHeader
				title="Messages"
				description="Feedback and contact requests sent from the public feedback form."
			/>

			<div className="flex flex-wrap items-center justify-between gap-3">
				<FilterPills<Filter>
					value={filter}
					onChange={setFilter}
					options={[
						{
							value: "open",
							label: "Open",
							count: counts && counts.pending + counts.in_progress,
						},
						{ value: "pending", label: "Pending", count: counts?.pending },
						{
							value: "in_progress",
							label: "In progress",
							count: counts?.in_progress,
						},
						{ value: "resolved", label: "Resolved", count: counts?.resolved },
						{ value: "archived", label: "Archived", count: counts?.archived },
						{ value: "all", label: "All" },
					]}
				/>
				<select
					value={category}
					onChange={(e) => setCategory(e.target.value as Category)}
					className="h-9 rounded-md border bg-background px-2 text-sm"
					aria-label="Category"
				>
					<option value="all">All categories</option>
					{FEEDBACK_CATEGORIES.map((c) => (
						<option key={c}>{c}</option>
					))}
				</select>
			</div>

			<div className="grid min-h-[480px] gap-0 overflow-hidden rounded-xl border lg:grid-cols-[360px_1fr]">
				<div className="divide-y border-b lg:border-b-0 lg:border-r">
					{shown.map((m) => (
						<button
							key={m.id}
							type="button"
							onClick={() => navigate({ search: { id: m.id } })}
							className={cn(
								"w-full px-4 py-3 text-left hover:bg-muted/60",
								selected?.id === m.id && "bg-muted",
							)}
						>
							<div className="flex items-center justify-between gap-2">
								<span
									className={cn(
										"text-sm",
										m.status === "pending" && "font-semibold",
									)}
								>
									{m.name}
								</span>
								<span className="text-xs text-muted-foreground">
									{timeAgo(m.createdAt)}
								</span>
							</div>
							<div className="text-xs text-muted-foreground">
								{m.category}
								{m.organizationName && ` · ${m.organizationName}`}
							</div>
							<div className="mt-1 truncate text-sm text-muted-foreground">
								{m.message}
							</div>
						</button>
					))}
					{shown.length === 0 && (
						<p className="p-6 text-center text-sm text-muted-foreground">
							{list.isPending
								? "Loading…"
								: list.isError
									? `Couldn't load messages: ${errorText(list.error)}`
									: filter === "open"
										? "Nothing waiting for a reply."
										: "No messages."}
						</p>
					)}
					{list.hasNextPage && (
						<div className="p-3 text-center">
							<Button
								size="sm"
								variant="ghost"
								disabled={list.isFetchingNextPage}
								onClick={() => list.fetchNextPage()}
							>
								{list.isFetchingNextPage ? "Loading…" : "Load older messages"}
							</Button>
						</div>
					)}
				</div>

				<div className="p-5">
					{selected ? (
						<div className="flex flex-col gap-5">
							<div className="flex flex-wrap items-start justify-between gap-3">
								<div>
									<h2 className="text-lg font-semibold">{selected.category}</h2>
									<div className="text-sm text-muted-foreground">
										from {selected.name} · {formatDateTime(selected.createdAt)}
									</div>
								</div>
								<FeedbackStatusBadge status={selected.status} />
							</div>
							<p className="whitespace-pre-wrap text-sm leading-relaxed">
								{selected.message}
							</p>
							<KeyValue
								rows={{
									Email:
										selected.email ??
										(selected.isAnonymous ? "Anonymous" : "—"),
									Organization: selected.organizationName ?? "—",
									"Message id": (
										<span className="font-mono">{selected.id}</span>
									),
								}}
							/>
							<div className="flex flex-wrap gap-2">
								{selected.email && (
									<Button asChild size="sm">
										<a href={replyHref(selected)}>
											<Mail /> Reply by email
										</a>
									</Button>
								)}
								{selected.status === "pending" && (
									<Button
										size="sm"
										variant="outline"
										disabled={update.isPending}
										onClick={() => setStatus(selected, "in_progress")}
									>
										Mark in progress
									</Button>
								)}
								{(selected.status === "pending" ||
									selected.status === "in_progress") && (
									<Button
										size="sm"
										variant="outline"
										disabled={update.isPending}
										onClick={() => setStatus(selected, "resolved")}
									>
										<CheckCircle2 /> Resolve
									</Button>
								)}
								{(selected.status === "resolved" ||
									selected.status === "archived") && (
									<Button
										size="sm"
										variant="outline"
										disabled={update.isPending}
										onClick={() => setStatus(selected, "pending")}
									>
										<RotateCcw /> Reopen
									</Button>
								)}
								{selected.status !== "archived" && (
									<Button
										size="sm"
										variant="outline"
										disabled={update.isPending}
										onClick={() => setStatus(selected, "archived")}
									>
										<Archive /> Archive
									</Button>
								)}
							</div>
						</div>
					) : (
						<p className="text-sm text-muted-foreground">
							{id && linked.isLoading
								? "Loading…"
								: id && !list.isPending
									? "That message doesn't exist."
									: shown.length > 0
										? "Select a message."
										: ""}
						</p>
					)}
				</div>
			</div>
			{notice}
		</div>
	);
}
