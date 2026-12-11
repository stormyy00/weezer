import { createFileRoute, Link } from "@tanstack/react-router";
import { RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
	MockBanner,
	PageHeader,
	PostStatusBadge,
	Section,
	StatCard,
	formatDateTime,
	timeAgo,
	useMockNotice,
} from "@/components/admin/shared";
import { EntityLink } from "@/components/admin/entity-link";
import {
	MOCK_QUEUE_STATS,
	MOCK_RAW_POSTS,
	type MockRawPost,
	type RawPostStatus,
} from "@/data/mock/admin";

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
	const [notice, notify] = useMockNotice();
	const s = MOCK_QUEUE_STATS;
	const total = ORDER.reduce((n, k) => n + s[k], 0);
	const failed = MOCK_RAW_POSTS.filter((p) => p.status === "failed");
	const limited = MOCK_RAW_POSTS.filter((p) => p.status === "rate_limited");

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
							onClick={() => notify("POST /api/queue/retry")}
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
			<MockBanner note="Maps to the scraper's existing /api/queue/* endpoints." />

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
					value={`${s.avgProcessingSec}s`}
					sub="per post"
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
					onReset={(id) => notify(`POST /api/queue/reset/${id}`)}
				/>
				<StuckTable
					title="Rate limited"
					posts={limited}
					onReset={(id) => notify(`POST /api/queue/reset/${id}`)}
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
	posts: MockRawPost[];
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
								<EntityLink kind="raw_post" id={p.id}>
									@{p.handle}
								</EntityLink>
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
