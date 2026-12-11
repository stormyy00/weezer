import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, ExternalLink, RotateCcw, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
	KeyValue,
	MockBanner,
	PageHeader,
	PostStatusBadge,
	Section,
	ToneBadge,
	formatDateTime,
	timeAgo,
	useMockNotice,
} from "@/components/admin/shared";
import { EntityLink } from "@/components/admin/entity-link";
import { getMockRawPost } from "@/data/mock/admin";

export const Route = createFileRoute("/admin/raw-posts/$id")({
	component: RouteComponent,
});

function RouteComponent() {
	const { id } = Route.useParams();
	const post = getMockRawPost(id);
	const [notice, notify] = useMockNotice();

	if (!post) {
		return (
			<div className="p-6">
				<div className="rounded-2xl border border-dashed p-10 text-center">
					<h1 className="text-xl font-semibold">Raw post not found</h1>
					<Button asChild className="mt-4">
						<Link to="/admin/raw-posts">Back to raw posts</Link>
					</Button>
				</div>
			</div>
		);
	}

	return (
		<div className="flex flex-col gap-6 p-4 md:p-6">
			<Link
				to="/admin/raw-posts"
				className="inline-flex w-fit items-center gap-1 text-sm text-muted-foreground hover:underline"
			>
				<ArrowLeft className="size-4" /> All raw posts
			</Link>
			<PageHeader
				title={`@${post.handle} post`}
				description={`${post.orgName} · posted ${formatDateTime(post.postedAt)}`}
				actions={
					<>
						<Button asChild variant="outline" size="sm">
							<a href={post.postUrl} target="_blank" rel="noopener noreferrer">
								<ExternalLink /> Open on Instagram
							</a>
						</Button>
						<Button
							variant="outline"
							size="sm"
							onClick={() => notify(`POST /api/queue/reset/${post.id}`)}
						>
							<RotateCcw /> Reprocess
						</Button>
						<Button
							variant="destructive"
							size="sm"
							onClick={() => notify(`DELETE raw_posts ${post.id}`)}
						>
							<Trash2 /> Delete
						</Button>
					</>
				}
			/>
			<MockBanner />

			<div className="grid gap-6 xl:grid-cols-3">
				<div className="flex flex-col gap-6 xl:col-span-2">
					<Section title="Caption">
						<p className="whitespace-pre-wrap text-sm leading-relaxed">
							{post.caption}
						</p>
						<div className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-6">
							{Array.from({ length: post.mediaCount }).map((_, i) => (
								<div
									key={i}
									className="flex aspect-square items-center justify-center rounded-md bg-muted text-xs text-muted-foreground"
								>
									Image {i + 1}
								</div>
							))}
						</div>
					</Section>

					<Section title="LLM result">
						<div className="flex flex-col gap-3 text-sm">
							<div className="flex items-center gap-2">
								<span className="text-muted-foreground">Is an event:</span>
								{post.isEvent === null ? (
									<span>Not decided yet</span>
								) : post.isEvent ? (
									<ToneBadge t="green">Yes</ToneBadge>
								) : (
									<ToneBadge t="gray">No</ToneBadge>
								)}
							</div>
							{post.evidence && (
								<div className="border-l-2 pl-3 text-muted-foreground">
									{post.evidence}
								</div>
							)}
							{post.eventIds.length > 0 && (
								<div>
									<div className="mb-1 font-medium">
										Events created from this post
									</div>
									<div className="flex flex-col gap-1">
										{post.eventIds.map((e) => (
											<EntityLink key={e.id} kind="event" id={e.id} icon>
												{e.title}
											</EntityLink>
										))}
									</div>
								</div>
							)}
						</div>
					</Section>

					{post.errorMessage && (
						<Section title="Last error">
							<pre className="whitespace-pre-wrap rounded-md bg-red-50 p-3 font-mono text-xs text-red-900 dark:bg-red-900/20 dark:text-red-200">
								{post.errorMessage}
							</pre>
						</Section>
					)}
				</div>

				<Section title="Processing">
					<KeyValue
						rows={[
							["Status", <PostStatusBadge status={post.status} />],
							["Attempts", post.attempts],
							[
								"Retry after",
								post.retryAfter
									? `${formatDateTime(post.retryAfter)} (${timeAgo(post.retryAfter)})`
									: "—",
							],
							[
								"Organization",
								<EntityLink kind="organization" id={post.orgId}>
									{post.orgName}
								</EntityLink>,
							],
							["Handle", `@${post.handle}`],
							[
								"Ingested by",
								post.jobId ? (
									<EntityLink kind="job" id={post.jobId}>
										<span className="font-mono">{post.jobId}</span>
									</EntityLink>
								) : (
									"—"
								),
							],
							["Posted", formatDateTime(post.postedAt)],
							["Ingested", formatDateTime(post.createdAt)],
							[
								"Media",
								`${post.mediaCount} file${post.mediaCount === 1 ? "" : "s"}`,
							],
							["Post id", <span className="font-mono">{post.id}</span>],
						]}
					/>
				</Section>
			</div>
			{notice}
		</div>
	);
}
