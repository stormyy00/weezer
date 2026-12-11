import { useMemo, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import {
	FilterPills,
	MockBanner,
	PageHeader,
	PostStatusBadge,
	ToneBadge,
	formatDateTime,
	timeAgo,
	useMockNotice,
} from "@/components/admin/shared";
import { EntityLink } from "@/components/admin/entity-link";
import { MOCK_RAW_POSTS, type RawPostStatus } from "@/data/mock/admin";

export const Route = createFileRoute("/admin/raw-posts/")({
	component: RouteComponent,
});

type Filter = "all" | RawPostStatus;

function RouteComponent() {
	const navigate = useNavigate();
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

			<div className="overflow-x-auto rounded-md border">
				<table className="w-full text-sm">
					<thead className="bg-ucr-blue text-left text-white dark:bg-ucr-gold dark:text-black">
						<tr>
							<th className="w-8 px-3 py-2">
								<Checkbox
									checked={rows.length > 0 && selected.length === rows.length}
									onCheckedChange={(v) =>
										setSelected(v ? rows.map((r) => r.id) : [])
									}
									aria-label="Select all"
									className="border-white"
								/>
							</th>
							<th className="px-3 py-2 font-medium">Post</th>
							<th className="px-3 py-2 font-medium">Organization</th>
							<th className="px-3 py-2 font-medium">Status</th>
							<th className="px-3 py-2 font-medium">Event?</th>
							<th className="px-3 py-2 font-medium text-right">Attempts</th>
							<th className="px-3 py-2 font-medium">Posted</th>
							<th className="px-3 py-2 font-medium">Job</th>
						</tr>
					</thead>
					<tbody className="divide-y">
						{rows.map((p) => (
							<tr
								key={p.id}
								className="cursor-pointer hover:bg-muted/50"
								onClick={() =>
									navigate({ to: "/admin/raw-posts/$id", params: { id: p.id } })
								}
							>
								<td
									className="px-3 py-2.5"
									onClick={(e) => e.stopPropagation()}
								>
									<Checkbox
										checked={selected.includes(p.id)}
										onCheckedChange={(v) => toggle(p.id, !!v)}
										aria-label="Select row"
									/>
								</td>
								<td className="max-w-sm px-3 py-2.5">
									<div className="truncate">{p.caption}</div>
									{p.errorMessage && (
										<div className="truncate text-xs text-red-600 dark:text-red-400">
											{p.errorMessage}
										</div>
									)}
								</td>
								<td
									className="px-3 py-2.5"
									onClick={(e) => e.stopPropagation()}
								>
									<EntityLink kind="organization" id={p.orgId}>
										{p.orgName}
									</EntityLink>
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
										<ToneBadge t="green">Yes ({p.eventIds.length})</ToneBadge>
									) : (
										<ToneBadge t="gray">No</ToneBadge>
									)}
								</td>
								<td className="px-3 py-2.5 text-right tabular-nums">
									{p.attempts}
								</td>
								<td
									className="whitespace-nowrap px-3 py-2.5"
									title={formatDateTime(p.postedAt)}
								>
									{timeAgo(p.postedAt)}
								</td>
								<td
									className="px-3 py-2.5"
									onClick={(e) => e.stopPropagation()}
								>
									{p.jobId ? (
										<EntityLink kind="job" id={p.jobId}>
											<span className="font-mono text-xs">{p.jobId}</span>
										</EntityLink>
									) : (
										<span className="text-muted-foreground">—</span>
									)}
								</td>
							</tr>
						))}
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
