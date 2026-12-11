import { useMemo, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { z } from "zod";
import { Archive, CheckCircle2, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
	FeedbackStatusBadge,
	FilterPills,
	KeyValue,
	MockBanner,
	PageHeader,
	formatDateTime,
	timeAgo,
	useMockNotice,
} from "@/components/admin/shared";
import {
	MOCK_FEEDBACK,
	type FeedbackStatus,
	type MockFeedback,
} from "@/data/mock/admin";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/admin/messages")({
	component: RouteComponent,
	validateSearch: z.object({ id: z.string().optional() }),
});

type Filter = "open" | "all" | FeedbackStatus;

function RouteComponent() {
	const { id } = Route.useSearch();
	const navigate = useNavigate({ from: "/admin/messages" });
	const [items, setItems] = useState<MockFeedback[]>(MOCK_FEEDBACK);
	const [filter, setFilter] = useState<Filter>("open");
	const [category, setCategory] = useState("all");
	const [reply, setReply] = useState("");
	const [notice, notify] = useMockNotice();

	const shown = useMemo(
		() =>
			items.filter(
				(m) =>
					(filter === "all" ||
						(filter === "open"
							? m.status === "pending" || m.status === "in_progress"
							: m.status === filter)) &&
					(category === "all" || m.category === category),
			),
		[items, filter, category],
	);
	const selected = items.find((m) => m.id === id) ?? shown[0];

	const setStatus = (m: MockFeedback, status: FeedbackStatus) => {
		setItems((xs) => xs.map((x) => (x.id === m.id ? { ...x, status } : x)));
		notify(`updateFeedbackStatus ${JSON.stringify({ id: m.id, status })}`);
	};

	return (
		<div className="flex flex-col gap-6 p-4 md:p-6">
			<PageHeader
				title="Messages"
				description="Feedback and contact requests sent from the public feedback form."
			/>
			<MockBanner note="Reads the feedback table in Part 2; replies would go out by email." />

			<div className="flex flex-wrap items-center justify-between gap-3">
				<FilterPills<Filter>
					value={filter}
					onChange={setFilter}
					options={[
						{
							value: "open",
							label: "Open",
							count: items.filter(
								(m) => m.status === "pending" || m.status === "in_progress",
							).length,
						},
						{ value: "pending", label: "Pending" },
						{ value: "in_progress", label: "In progress" },
						{ value: "resolved", label: "Resolved" },
						{ value: "archived", label: "Archived" },
						{ value: "all", label: "All", count: items.length },
					]}
				/>
				<select
					value={category}
					onChange={(e) => setCategory(e.target.value)}
					className="h-9 rounded-md border bg-background px-2 text-sm"
					aria-label="Category"
				>
					<option value="all">All categories</option>
					<option>Organization Contact</option>
					<option>Bug Report</option>
					<option>Feature Request</option>
					<option>General Feedback</option>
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
							No messages.
						</p>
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
								rows={[
									[
										"Email",
										selected.email ??
											(selected.isAnonymous ? "Anonymous" : "—"),
									],
									["Organization", selected.organizationName ?? "—"],
									[
										"Message id",
										<span className="font-mono">{selected.id}</span>,
									],
								]}
							/>
							<div className="flex flex-wrap gap-2">
								<Button
									size="sm"
									variant="outline"
									onClick={() => setStatus(selected, "in_progress")}
								>
									Mark in progress
								</Button>
								<Button
									size="sm"
									variant="outline"
									onClick={() => setStatus(selected, "resolved")}
								>
									<CheckCircle2 /> Resolve
								</Button>
								<Button
									size="sm"
									variant="outline"
									onClick={() => setStatus(selected, "archived")}
								>
									<Archive /> Archive
								</Button>
							</div>
							{selected.email && (
								<div className="flex flex-col gap-2">
									<Textarea
										value={reply}
										onChange={(e) => setReply(e.target.value)}
										placeholder={`Reply to ${selected.email}…`}
										rows={4}
									/>
									<Button
										size="sm"
										className="w-fit bg-ucr-blue text-white hover:bg-ucr-blue/90 dark:bg-ucr-gold dark:text-black"
										disabled={!reply.trim()}
										onClick={() => {
											notify(
												`replyToFeedback ${JSON.stringify({ id: selected.id, body: reply })}`,
											);
											setReply("");
										}}
									>
										<Mail /> Send reply
									</Button>
								</div>
							)}
						</div>
					) : (
						<p className="text-sm text-muted-foreground">Select a message.</p>
					)}
				</div>
			</div>
			{notice}
		</div>
	);
}
