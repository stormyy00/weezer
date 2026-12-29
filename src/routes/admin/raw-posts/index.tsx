import { createFileRoute, Link } from "@tanstack/react-router";
import {
	ArrowRight,
	ArrowUpRight,
	ChevronRight,
	RotateCcw,
} from "lucide-react";
import { Fragment, useMemo, useState } from "react";
import {
	FilterPills,
	formatDateTime,
	MockBanner,
	PageHeader,
	PostStatusBadge,
	ToneBadge,
	timeAgo,
	useMockNotice,
} from "@/components/admin/shared";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import {
	MOCK_RAW_POSTS,
	type MockRawPost,
	type RawPostStatus,
} from "@/data/mock/admin";
import { cn } from "@/lib/utils";

const INTERACTIVE =
	"a, button, input, label, [role='checkbox'], [role='menuitem']";

export const Route = createFileRoute("/admin/raw-posts/")({
	component: RouteComponent,
});

type Filter = "all" | RawPostStatus;

function RouteComponent() {
	const [filter, setFilter] = useState<Filter>("all");
	const [q, setQ] = useState("");
	const [selected, setSelected] = useState<string[]>([]);
	const [notice, notify] = useMockNotice();

	const rows = useMemo(
		() =>
			MOCK_RAW_POSTS.filter(
				(p) =>
					(filter === "all" || p.status === filter) &&
					(!q ||
						p.handle.includes(q.toLowerCase()) ||
						p.caption.toLowerCase().includes(q.toLowerCase())),
			),
		[filter, q],
	);
	const count = (s: RawPostStatus) =>
		MOCK_RAW_POSTS.filter((p) => p.status === s).length;
	const [expanded, setExpanded] = useState<Record<string, boolean>>({});
	const toggleRow = (id: string) =>
		setExpanded((e) => ({ ...e, [id]: !e[id] }));
	const allVisibleSelected =
		rows.length > 0 && rows.every((r) => selected.includes(r.id));
	const toggle = (id: string, v: boolean) =>
		setSelected((s) => (v ? [...s, id] : s.filter((x) => x !== id)));

	return (
		<div className="flex flex-col gap-6 p-4 md:p-6">
			<PageHeader
				title="Raw posts"
				description="Every Instagram post the scraper pulled in, before and after the LLM decides whether it's an event."
				actions={
					selected.length > 0 && (
						<Button
							size="sm"
							variant="outline"
							onClick={() =>
								notify(
									`POST /api/queue/reset ${JSON.stringify({ ids: selected })}`,
								)
							}
						>
							<RotateCcw /> Reprocess {selected.length} selected
						</Button>
					)
				}
			/>
			<MockBanner />

			<div className="flex flex-wrap items-center justify-between gap-3">
				<FilterPills<Filter>
					value={filter}
					onChange={setFilter}
					options={[
						{ value: "all", label: "All", count: MOCK_RAW_POSTS.length },
						{ value: "pending", label: "Pending", count: count("pending") },
						{
							value: "processing",
							label: "Processing",
							count: count("processing"),
						},
						{
							value: "completed",
							label: "Completed",
							count: count("completed"),
						},
						{ value: "failed", label: "Failed", count: count("failed") },
						{
							value: "rate_limited",
							label: "Rate limited",
							count: count("rate_limited"),
						},
					]}
				/>
				<Input
					value={q}
					onChange={(e) => setQ(e.target.value)}
					placeholder="Search handle or caption…"
					className="w-64"
				/>
			</div>

			<div className="overflow-x-auto rounded-lg border">
				<table className="w-full text-sm">
					<thead className="bg-muted/40 text-left text-xs text-muted-foreground">
						<tr className="border-b">
							<th className="w-8 px-2 py-2" />
							<th className="w-8 px-2 py-2">
								<Checkbox
									checked={allVisibleSelected}
									onCheckedChange={(v) =>
										setSelected((s) =>
											v
												? [...new Set([...s, ...rows.map((r) => r.id)])]
												: s.filter((id) => !rows.some((r) => r.id === id)),
										)
									}
									aria-label="Select all"
								/>
							</th>
							<th className="px-3 py-2 font-medium">Post</th>
							<th className="px-3 py-2 font-medium">Organization</th>
							<th className="px-3 py-2 font-medium">Status</th>
							<th className="px-3 py-2 font-medium">Event?</th>
							<th className="px-3 py-2 text-right font-medium">Attempts</th>
							<th className="px-3 py-2 font-medium">Posted</th>
						</tr>
					</thead>
					<tbody className="divide-y">
						{rows.map((p) => {
							const open = !!expanded[p.id];
							return (
								<Fragment key={p.id}>
									<tr
										aria-expanded={open}
										onClick={(e) => {
											if ((e.target as HTMLElement).closest(INTERACTIVE))
												return;
											toggleRow(p.id);
										}}
										className={cn(
											"cursor-pointer hover:bg-muted/50",
											open && "bg-muted/30",
										)}
									>
										<td className="px-2 py-2.5">
											<button
												type="button"
												onClick={() => toggleRow(p.id)}
												aria-label={open ? "Collapse row" : "Expand row"}
												aria-expanded={open}
												className="flex size-6 items-center justify-center rounded text-muted-foreground hover:bg-muted hover:text-foreground"
											>
												<ChevronRight
													className={cn(
														"size-4 transition-transform",
														open && "rotate-90",
													)}
												/>
											</button>
										</td>
										<td className="px-2 py-2.5">
											<Checkbox
												checked={selected.includes(p.id)}
												onCheckedChange={(v) => toggle(p.id, !!v)}
												aria-label="Select row"
											/>
										</td>
										<td className="max-w-sm px-3 py-2.5">
											<div className="truncate text-foreground">
												{p.caption}
											</div>
											{p.errorMessage && (
												<div className="truncate text-xs text-red-600 dark:text-red-400">
													{p.errorMessage}
												</div>
											)}
										</td>
										<td className="px-3 py-2.5">
											<div className="text-foreground">{p.orgName}</div>
											<div className="text-xs text-muted-foreground">
												@{p.handle}
											</div>
										</td>
										<td className="px-3 py-2.5">
											<PostStatusBadge status={p.status} />
										</td>
										<td className="px-3 py-2.5">
											{p.isEvent === null ? (
												<span className="text-muted-foreground">—</span>
											) : p.isEvent ? (
												<ToneBadge t="green">
													Yes ({p.eventIds.length})
												</ToneBadge>
											) : (
												<ToneBadge t="gray">No</ToneBadge>
											)}
										</td>
										<td className="px-3 py-2.5 text-right tabular-nums">
											{p.attempts}
										</td>
										<td
											className="whitespace-nowrap px-3 py-2.5 text-muted-foreground"
											title={formatDateTime(p.postedAt)}
										>
											{timeAgo(p.postedAt)}
										</td>
									</tr>
									{open && (
										<tr className="bg-muted/30">
											<td colSpan={8} className="p-0">
												<div className="border-l-2 border-foreground/20 py-4 pr-4 pl-12">
													<RawPostPreview
														post={p}
														onReprocess={() =>
															notify(`POST /api/queue/reset/${p.id}`)
														}
													/>
												</div>
											</td>
										</tr>
									)}
								</Fragment>
							);
						})}
						{rows.length === 0 && (
							<tr>
								<td
									colSpan={8}
									className="px-3 py-10 text-center text-muted-foreground"
								>
									No posts match.
								</td>
							</tr>
						)}
					</tbody>
				</table>
			</div>
			{notice}
		</div>
	);
}

const PreviewField = ({
	label,
	children,
}: {
	label: string;
	children: React.ReactNode;
}) => (
	<div className="min-w-0">
		<div className="text-xs text-muted-foreground">{label}</div>
		<div className="mt-0.5 text-sm text-foreground">{children}</div>
	</div>
);

const linkText = "text-foreground underline-offset-4 hover:underline";

const RawPostPreview = ({
	post,
	onReprocess,
}: {
	post: MockRawPost;
	onReprocess: () => void;
}) => (
	<div className="flex flex-col gap-4 md:flex-row">
		<div className="flex min-w-0 flex-1 flex-col gap-3">
			<p className="whitespace-pre-wrap text-sm leading-relaxed text-foreground">
				{post.caption}
			</p>
			{post.errorMessage && (
				<pre className="whitespace-pre-wrap break-words rounded-md border border-red-200 bg-red-50/60 p-2 font-mono text-xs text-red-800 dark:border-red-900/60 dark:bg-red-950/30 dark:text-red-300">
					{post.errorMessage}
				</pre>
			)}
			<div className="grid grid-cols-2 gap-x-6 gap-y-3 lg:grid-cols-4">
				<PreviewField label="Organization">
					<Link
						to="/admin/organizations/$id"
						params={{ id: post.orgId }}
						className={linkText}
					>
						{post.orgName}
					</Link>
				</PreviewField>
				<PreviewField label="LLM evidence">
					{post.evidence ?? <span className="text-muted-foreground">—</span>}
				</PreviewField>
				<PreviewField label="Events created">
					{post.eventIds.length === 0 ? (
						<span className="text-muted-foreground">None</span>
					) : (
						<span className="flex flex-col">
							{post.eventIds.map((e) => (
								<Link
									key={e.id}
									to="/admin/events/$id"
									params={{ id: e.id }}
									className={linkText}
								>
									{e.title}
								</Link>
							))}
						</span>
					)}
				</PreviewField>
				<PreviewField label="Ingested by">
					{post.jobId ? (
						<Link
							to="/admin/jobs/$id"
							params={{ id: post.jobId }}
							className={`${linkText} font-mono text-xs`}
						>
							{post.jobId}
						</Link>
					) : (
						<span className="text-muted-foreground">—</span>
					)}
				</PreviewField>
			</div>
		</div>
		<div className="flex shrink-0 gap-2 md:flex-col md:items-stretch">
			<Button asChild size="sm">
				<Link to="/admin/raw-posts/$id" params={{ id: post.id }}>
					Open
					<ArrowRight />
				</Link>
			</Button>
			<Button size="sm" variant="outline" onClick={onReprocess}>
				<RotateCcw />
				Reprocess
			</Button>
			<Button asChild size="sm" variant="ghost">
				<a href={post.postUrl} target="_blank" rel="noopener noreferrer">
					Instagram
					<ArrowUpRight />
				</a>
			</Button>
		</div>
	</div>
);
