import { Link } from "@tanstack/react-router";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Building blocks for admin detail pages (event, organization, ...).
 * Neutral surfaces, thin borders, muted labels: one look for every
 * "click a row, open its page" screen.
 */

export const DetailHeader = ({
	back,
	title,
	leading,
	badges,
	subtitle,
	actions,
}: {
	back: { to: string; label: string };
	title: ReactNode;
	leading?: ReactNode;
	badges?: ReactNode;
	subtitle?: ReactNode;
	actions?: ReactNode;
}) => (
	<div className="flex flex-col gap-4 border-b pb-6">
		<Link
			to={back.to}
			className="inline-flex w-fit items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
		>
			<ArrowLeft className="size-3.5" />
			{back.label}
		</Link>
		<div className="flex flex-wrap items-start justify-between gap-4">
			<div className="flex min-w-0 items-center gap-4">
				{leading}
				<div className="min-w-0">
					<div className="flex flex-wrap items-center gap-2">
						<h1 className="text-2xl font-semibold tracking-tight text-foreground">
							{title}
						</h1>
						{badges}
					</div>
					{subtitle && (
						<div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground">
							{subtitle}
						</div>
					)}
				</div>
			</div>
			{actions && (
				<div className="flex flex-wrap items-center gap-2">{actions}</div>
			)}
		</div>
	</div>
);

/** Bordered card with a quiet header row. */
export const Panel = ({
	title,
	actions,
	children,
	flush = false,
	className,
}: {
	title: ReactNode;
	actions?: ReactNode;
	children: ReactNode;
	/** Drop the body padding, for tables and lists that run edge to edge. */
	flush?: boolean;
	className?: string;
}) => (
	<section
		className={cn("overflow-hidden rounded-lg border bg-card", className)}
	>
		<div className="flex min-h-11 items-center justify-between gap-2 border-b px-4 py-2">
			<h2 className="text-sm font-medium text-foreground">{title}</h2>
			{actions}
		</div>
		<div className={flush ? undefined : "p-4"}>{children}</div>
	</section>
);

/** Label/value rows separated by hairlines. */
export const Properties = ({
	items,
}: {
	items: Array<[label: string, value: ReactNode] | false | null | undefined>;
}) => (
	<dl className="divide-y text-sm">
		{items.filter(Boolean).map((item) => {
			const [label, value] = item as [string, ReactNode];
			return (
				<div
					key={label}
					className="grid grid-cols-[8rem_1fr] items-baseline gap-3 px-4 py-2.5"
				>
					<dt className="text-muted-foreground">{label}</dt>
					<dd className="min-w-0 break-words text-foreground">
						{value ?? <Empty />}
					</dd>
				</div>
			);
		})}
	</dl>
);

export const Empty = ({ children = "—" }: { children?: ReactNode }) => (
	<span className="text-muted-foreground">{children}</span>
);

/** LLM confidence as a small dot and percent, not a loud pill. */
export const Confidence = ({ score }: { score?: number | null }) => {
	if (score === undefined || score === null) return null;
	const pct = Math.round(score * 100);
	const level = score > 0.8 ? "high" : score > 0.6 ? "medium" : "low";
	return (
		<span
			className="inline-flex items-center gap-1.5 text-xs tabular-nums text-muted-foreground"
			title={`Extraction confidence: ${level}`}
		>
			<span
				className={cn(
					"size-1.5 rounded-full",
					level === "high" && "bg-emerald-500",
					level === "medium" && "bg-amber-500",
					level === "low" && "bg-red-500",
				)}
			/>
			{pct}%
		</span>
	);
};

/** Plain external link with a small arrow. */
export const ExternalText = ({
	href,
	children,
	className,
}: {
	href: string;
	children: ReactNode;
	className?: string;
}) => (
	<a
		href={href}
		target="_blank"
		rel="noopener noreferrer"
		className={cn(
			"inline-flex max-w-full items-center gap-0.5 text-foreground underline-offset-4 hover:underline",
			className,
		)}
	>
		<span className="truncate">{children}</span>
		<ArrowUpRight className="size-3.5 shrink-0 text-muted-foreground" />
	</a>
);

/** Monospace id that stays readable when long. */
export const Mono = ({ children }: { children: ReactNode }) => (
	<span className="break-all font-mono text-xs">{children}</span>
);

export const NotFound = ({
	what,
	back,
}: {
	what: string;
	back: { to: string; label: string };
}) => (
	<div className="mx-auto flex max-w-md flex-col items-center gap-3 py-24 text-center">
		<h1 className="text-lg font-semibold">{what} not found</h1>
		<p className="text-sm text-muted-foreground">
			It may have been deleted, or the link is wrong.
		</p>
		<Link
			to={back.to}
			className="text-sm text-foreground underline underline-offset-4"
		>
			{back.label}
		</Link>
	</div>
);
