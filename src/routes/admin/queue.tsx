import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { RotateCcw } from "lucide-react";
import {
	errorText,
	formatDateTime,
	PageHeader,
	PostStatusBadge,
	Section,
	StatCard,
	timeAgo,
	useNotice,
} from "@/components/admin/shared";
import { Button } from "@/components/ui/button";
import type { RawPostStatus } from "@/data/mock/admin";
import {
	getQueueStats,
	getStuckPosts,
	launchJob,
	resetPost,
	type StuckPost,
} from "@/fn/jobs";

export const Route = createFileRoute("/admin/queue")({
	component: RouteComponent,
});

const ORDER: RawPostStatus[] = [
	"pending",
	"processing",
	"completed",
	"failed",
	"rate_limited",
];
const COLORS: Record<RawPostStatus, string> = {
	pending: "bg-neutral-400",
	processing: "bg-sky-500",
	completed: "bg-emerald-500",
	failed: "bg-red-500",
	rate_limited: "bg-amber-500",
};

function RouteComponent() {
	const [notice, notify] = useNotice();
	const navigate = useNavigate();
	const qc = useQueryClient();
	const statsQuery = useQuery({
		queryKey: ["admin-queue-stats"],
		queryFn: () => getQueueStats(),
		refetchInterval: 15_000,
	});
	const stuck =
		useQuery({
			queryKey: ["admin-stuck-posts"],
			queryFn: () => getStuckPosts(),
			refetchInterval: 15_000,
		}).data ?? [];
	const retry = useMutation({
		mutationFn: () => launchJob({ data: { type: "retry", params: {} } }),
		onSuccess: ({ id }) => navigate({ to: "/admin/jobs/$id", params: { id } }),
		onError: (e) => notify(errorText(e), true),
	});
	const reset = useMutation({
		mutationFn: (id: string) => resetPost({ data: { id } }),
		onSuccess: () => {
			notify("Post moved back to pending");
			qc.invalidateQueries({ queryKey: ["admin-stuck-posts"] });
			qc.invalidateQueries({ queryKey: ["admin-queue-stats"] });
		},
		onError: (e) => notify(errorText(e), true),
	});

	const s = statsQuery.data;
	if (!s) {
		return (
			<div className="p-6 text-muted-foreground">
				{statsQuery.error
					? `Could not load the queue: ${errorText(statsQuery.error)}`
					: "Loading queue…"}
			</div>
		);
	}
	const total = ORDER.reduce((n, k) => n + s[k], 0) || 1;
	const failed = stuck.filter((p) => p.status === "failed");
	const limited = stuck.filter((p) => p.status === "rate_limited");

	return (
		<div className="flex flex-col gap-6 p-4 md:p-6">
			<PageHeader
				title="Queue"
				description="Raw posts waiting for the LLM pipeline, and the ones that got stuck."
				actions={
					<>
						<Button
							variant="outline"
							size="sm"
							disabled={retry.isPending}
							onClick={() => retry.mutate()}
						>
							<RotateCcw /> Retry failed + rate limited
						</Button>
						<Button
							asChild
							size="sm"
							className="bg-ucr-blue text-white hover:bg-ucr-blue/90 dark:bg-ucr-gold dark:text-black"
						>
							<Link to="/admin/jobs">Run pipeline</Link>
						</Button>
					</>
				}
			/>

			<div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
				<StatCard
					label="Pending"
					value={s.pending}
					sub={`oldest ${timeAgo(s.oldestPendingAt)}`}
				/>
				<StatCard label="Processing" value={s.processing} />
				<StatCard
					label="Completed"
					value={s.completed.toLocaleString()}
					t="green"
				/>
				<StatCard label="Failed" value={s.failed} t="red" />
				<StatCard label="Rate limited" value={s.rate_limited} t="amber" />
				<StatCard
					label="Avg processing"
					value={s.avgProcessingSec ? `${s.avgProcessingSec.toFixed(1)}s` : "—"}
					sub="per post, last 7 days"
				/>
			</div>

			<Section title="Breakdown">
				<div className="flex h-4 w-full overflow-hidden rounded-full">
					{ORDER.map((k) => (
						<div
							key={k}
							className={COLORS[k]}
							style={{
								width: `${(s[k] / total) * 100}%`,
								minWidth: s[k] ? 4 : 0,
							}}
							title={`${k}: ${s[k]}`}
						/>
					))}
				</div>
				<div className="mt-3 flex flex-wrap gap-4 text-xs text-muted-foreground">
					{ORDER.map((k) => (
						<span key={k} className="inline-flex items-center gap-1.5">
							<span className={`size-2 rounded-full ${COLORS[k]}`} />{" "}
							{k.replace("_", " ")} {s[k].toLocaleString()}
						</span>
					))}
				</div>
			</Section>

			<div className="grid gap-6 xl:grid-cols-2">
				<StuckTable
					title="Failed"
					posts={failed}
					onReset={(id) => reset.mutate(id)}
				/>
				<StuckTable
					title="Rate limited"
					posts={limited}
					onReset={(id) => reset.mutate(id)}
				/>
			</div>
			{notice}
		</div>
	);
}

const StuckTable = ({
	title,
	posts,
	onReset,
}: {
	title: string;
	posts: StuckPost[];
	onReset: (id: string) => void;
}) => (
	<Section title={`${title} (${posts.length})`}>
		{posts.length === 0 ? (
			<p className="text-sm text-muted-foreground">Nothing stuck here.</p>
		) : (
			<div className="divide-y">
				{posts.map((p) => (
					<div
						key={p.id}
						className="flex items-start justify-between gap-3 py-2.5 text-sm"
					>
						<div className="min-w-0">
							<div className="flex items-center gap-2">
								<a
									href={p.postUrl}
									target="_blank"
									rel="noopener noreferrer"
									className="font-medium text-ucr-blue hover:underline dark:text-ucr-yellow"
								>
									@{p.handle}
								</a>
								<PostStatusBadge status={p.status} />
								<span className="text-xs text-muted-foreground">
									{p.attempts} attempts
								</span>
							</div>
							<div className="mt-0.5 truncate font-mono text-xs text-muted-foreground">
								{p.errorMessage}
							</div>
							{p.retryAfter && (
								<div className="text-xs text-muted-foreground">
									Retry after {formatDateTime(p.retryAfter)}
								</div>
							)}
						</div>
						<Button size="sm" variant="outline" onClick={() => onReset(p.id)}>
							Reset
						</Button>
					</div>
				))}
			</div>
		)}
	</Section>
);
