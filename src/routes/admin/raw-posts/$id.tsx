import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowUpRight, MoreHorizontal, RotateCcw } from "lucide-react";
import {
	DetailHeader,
	Empty,
	Mono,
	NotFound,
	Panel,
	Properties,
} from "@/components/admin/detail";
import {
	formatDateTime,
	MockBanner,
	PostStatusBadge,
	ToneBadge,
	timeAgo,
	useMockNotice,
} from "@/components/admin/shared";
import { Button } from "@/components/ui/button";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { getMockRawPost } from "@/data/mock/admin";

export const Route = createFileRoute("/admin/raw-posts/$id")({
	component: RouteComponent,
});

const linkText = "text-foreground underline-offset-4 hover:underline";

function RouteComponent() {
	const { id } = Route.useParams();
	const post = getMockRawPost(id);
	const [notice, notify] = useMockNotice();

	if (!post) {
		return (
			<NotFound
				what="Raw post"
				back={{ to: "/admin/raw-posts", label: "Raw posts" }}
			/>
		);
	}

	return (
		<div className="mx-auto flex w-full max-w-6xl flex-col gap-6 p-4 md:p-6">
			<DetailHeader
				back={{ to: "/admin/raw-posts", label: "Raw posts" }}
				title={`@${post.handle}`}
				badges={<PostStatusBadge status={post.status} />}
				subtitle={
					<>
						<Link
							to="/admin/organizations/$id"
							params={{ id: post.orgId }}
							className={linkText}
						>
							{post.orgName}
						</Link>
						<span aria-hidden>·</span>
						<span>Posted {formatDateTime(post.postedAt)}</span>
					</>
				}
				actions={
					<>
						<Button asChild variant="outline" size="sm">
							<a href={post.postUrl} target="_blank" rel="noopener noreferrer">
								Instagram
								<ArrowUpRight />
							</a>
						</Button>
						<Button
							size="sm"
							onClick={() => notify(`POST /api/queue/reset/${post.id}`)}
						>
							<RotateCcw />
							Reprocess
						</Button>
						<DropdownMenu>
							<DropdownMenuTrigger asChild>
								<Button variant="outline" size="icon-sm" aria-label="More">
									<MoreHorizontal />
								</Button>
							</DropdownMenuTrigger>
							<DropdownMenuContent align="end">
								<DropdownMenuItem
									onSelect={() => notify(`DELETE raw_posts ${post.id}`)}
									className="text-destructive focus:text-destructive"
								>
									Delete post
								</DropdownMenuItem>
							</DropdownMenuContent>
						</DropdownMenu>
					</>
				}
			/>
			<MockBanner />

			<div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
				<div className="flex min-w-0 flex-col gap-6">
					{post.errorMessage && (
						<div className="rounded-lg border border-red-200 bg-red-50/60 px-4 py-3 dark:border-red-900/60 dark:bg-red-950/30">
							<div className="text-sm font-medium text-red-900 dark:text-red-200">
								Last attempt failed
							</div>
							<pre className="mt-1 whitespace-pre-wrap break-words font-mono text-xs text-red-800 dark:text-red-300">
								{post.errorMessage}
							</pre>
						</div>
					)}

					<Panel title="Caption">
						<p className="whitespace-pre-wrap text-sm leading-relaxed text-foreground">
							{post.caption}
						</p>
					</Panel>

					<Panel
						title="LLM result"
						flush
						actions={
							post.isEvent === null ? (
								<ToneBadge t="gray">Not decided</ToneBadge>
							) : post.isEvent ? (
								<ToneBadge t="green">Event</ToneBadge>
							) : (
								<ToneBadge t="gray">Not an event</ToneBadge>
							)
						}
					>
						<Properties
							items={[
								[
									"Evidence",
									post.evidence ?? <Empty>No evidence recorded.</Empty>,
								],
								[
									"Events created",
									post.eventIds.length > 0 ? (
										<ul key="v8" className="flex flex-col gap-1">
											{post.eventIds.map((e) => (
												<li key={e.id}>
													<Link
														to="/admin/events/$id"
														params={{ id: e.id }}
														className={linkText}
													>
														{e.title}
													</Link>
												</li>
											))}
										</ul>
									) : (
										<Empty key="v9">None</Empty>
									),
								],
							]}
						/>
					</Panel>
				</div>

				<div className="flex flex-col gap-6">
					<Panel title="Processing" flush>
						<Properties
							items={[
								["Status", <PostStatusBadge key="s" status={post.status} />],
								["Attempts", post.attempts],
								post.retryAfter
									? [
											"Retry after",
											<span key="r" className="flex flex-wrap gap-x-2">
												{formatDateTime(post.retryAfter)}
												<span className="text-muted-foreground">
													{timeAgo(post.retryAfter)}
												</span>
											</span>,
										]
									: null,
								[
									"Ingested by",
									post.jobId ? (
										<Link
											key="job"
											to="/admin/jobs/$id"
											params={{ id: post.jobId }}
											className={linkText}
										>
											<Mono>{post.jobId}</Mono>
										</Link>
									) : null,
								],
								["Ingested", formatDateTime(post.createdAt)],
							]}
						/>
					</Panel>

					<Panel title="Post" flush>
						<Properties
							items={[
								[
									"Organization",
									<Link
										key="o"
										to="/admin/organizations/$id"
										params={{ id: post.orgId }}
										className={linkText}
									>
										{post.orgName}
									</Link>,
								],
								["Handle", `@${post.handle}`],
								["Posted", formatDateTime(post.postedAt)],
								[
									"Media",
									`${post.mediaCount} file${post.mediaCount === 1 ? "" : "s"}`,
								],
								["ID", <Mono key="id">{post.id}</Mono>],
							]}
						/>
					</Panel>
				</div>
			</div>
			{notice}
		</div>
	);
}
