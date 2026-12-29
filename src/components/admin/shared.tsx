import { Link } from "@tanstack/react-router";
import { FlaskConical } from "lucide-react";
import { type ReactNode, useEffect, useState } from "react";
import { Badge } from "@/components/ui/badge";
import type {
	AlertSeverity,
	JobStatus,
	RawPostStatus,
} from "@/data/mock/admin";
import type { FeedbackStatus } from "@/fn/feedback";
import { cn } from "@/lib/utils";

// ============================================
// Formatting helpers
// ============================================

/**
 * "5m ago", "3h ago", "2d ago". Pages backed by real data use the current time;
 * mock pages show their fixed sample dates relative to now.
 */
export const timeAgo = (
	iso: string | null | undefined,
	now: Date = new Date(),
) => {
	if (!iso) return "—";
	const diff = now.getTime() - new Date(iso).getTime();
	const future = diff < 0;
	const abs = Math.abs(diff);
	const m = Math.round(abs / 60_000);
	let s: string;
	if (m < 1) s = "just now";
	else if (m < 60) s = `${m}m`;
	else if (m < 60 * 24) s = `${Math.round(m / 60)}h`;
	else s = `${Math.round(m / (60 * 24))}d`;
	if (s === "just now") return s;
	return future ? `in ${s}` : `${s} ago`;
};

export const formatDateTime = (iso: string | null | undefined) =>
	iso
		? new Date(iso).toLocaleString("en-US", {
				timeZone: "America/Los_Angeles",
				month: "short",
				day: "numeric",
				hour: "numeric",
				minute: "2-digit",
			})
		: "—";

export const formatDuration = (
	start: string | null,
	end: string | null,
	now: Date = new Date(),
) => {
	if (!start) return "—";
	const ms = (end ? new Date(end) : now).getTime() - new Date(start).getTime();
	const sec = Math.round(ms / 1000);
	if (sec < 60) return `${sec}s`;
	const min = Math.floor(sec / 60);
	if (min < 60) return `${min}m ${sec % 60}s`;
	return `${Math.floor(min / 60)}h ${min % 60}m`;
};

// ============================================
// Status badges
// ============================================

const tone = {
	green:
		"bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-200",
	blue: "bg-sky-100 text-sky-800 dark:bg-sky-900/50 dark:text-sky-200",
	amber: "bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-200",
	red: "bg-red-100 text-red-800 dark:bg-red-900/50 dark:text-red-200",
	gray: "bg-neutral-100 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300",
} as const;

type Tone = keyof typeof tone;

export const ToneBadge = ({
	t,
	children,
	className,
}: {
	t: Tone;
	children: ReactNode;
	className?: string;
}) => (
	<Badge className={cn("border-transparent capitalize", tone[t], className)}>
		{children}
	</Badge>
);

const jobTone: Record<JobStatus, Tone> = {
	queued: "gray",
	running: "blue",
	paused: "amber",
	succeeded: "green",
	partial: "amber",
	failed: "red",
	cancelled: "gray",
};

export const JobStatusBadge = ({ status }: { status: JobStatus }) => (
	<ToneBadge t={jobTone[status]}>
		{status === "running" && (
			<span className="size-1.5 rounded-full bg-current animate-pulse" />
		)}
		{status}
	</ToneBadge>
);

const postTone: Record<RawPostStatus, Tone> = {
	pending: "gray",
	processing: "blue",
	completed: "green",
	failed: "red",
	rate_limited: "amber",
};

export const PostStatusBadge = ({ status }: { status: RawPostStatus }) => (
	<ToneBadge t={postTone[status]}>{status.replace("_", " ")}</ToneBadge>
);

const severityTone: Record<AlertSeverity, Tone> = {
	info: "blue",
	success: "green",
	warning: "amber",
	error: "red",
};

export const SeverityDot = ({ severity }: { severity: AlertSeverity }) => (
	<span
		className={cn(
			"inline-block size-2 rounded-full shrink-0",
			severity === "info" && "bg-sky-500",
			severity === "success" && "bg-emerald-500",
			severity === "warning" && "bg-amber-500",
			severity === "error" && "bg-red-500",
		)}
	/>
);

export const SeverityBadge = ({ severity }: { severity: AlertSeverity }) => (
	<ToneBadge t={severityTone[severity]}>{severity}</ToneBadge>
);

const feedbackTone: Record<FeedbackStatus, Tone> = {
	pending: "amber",
	in_progress: "blue",
	resolved: "green",
	archived: "gray",
};

export const FeedbackStatusBadge = ({ status }: { status: FeedbackStatus }) => (
	<ToneBadge t={feedbackTone[status]}>{status.replace("_", " ")}</ToneBadge>
);

/** organizations.status: -1 rejected, 0 pending, 1 approved */
export const OrgStatusBadge = ({ status }: { status: number }) =>
	status === 1 ? (
		<ToneBadge t="green">Active</ToneBadge>
	) : status === 0 ? (
		<ToneBadge t="amber">Pending</ToneBadge>
	) : (
		<ToneBadge t="gray">Rejected</ToneBadge>
	);

// ============================================
// Layout pieces
// ============================================

export const PageHeader = ({
	title,
	description,
	actions,
}: {
	title: string;
	description?: string;
	actions?: ReactNode;
}) => (
	<div className="flex flex-wrap items-start justify-between gap-4">
		<div>
			<h1 className="text-2xl font-bold text-gray-900 dark:text-white">
				{title}
			</h1>
			{description && (
				<p className="text-sm text-muted-foreground mt-1">{description}</p>
			)}
		</div>
		{actions && <div className="flex flex-wrap gap-2">{actions}</div>}
	</div>
);

/** Shown on every page that still renders mock data. Remove per page in Part 2. */
export const MockBanner = ({ note }: { note?: string }) => (
	<div className="flex items-center gap-2 rounded-lg border border-dashed border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-900 dark:border-amber-700 dark:bg-amber-900/20 dark:text-amber-200">
		<FlaskConical className="size-4 shrink-0" />
		<span>
			<strong>Mock data.</strong>{" "}
			{note ?? "Buttons on this page are not wired to the scraper yet."}
		</span>
	</div>
);

export const StatCard = ({
	label,
	value,
	sub,
	t,
	to,
}: {
	label: string;
	value: ReactNode;
	sub?: ReactNode;
	t?: Tone;
	to?: string;
}) => {
	const inner = (
		<div
			className={cn(
				"rounded-xl border bg-card p-4 h-full transition-colors",
				to && "hover:border-ucr-blue/50 dark:hover:border-ucr-gold/50",
			)}
		>
			<div className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
				{label}
			</div>
			<div
				className={cn(
					"mt-1 text-2xl font-bold tabular-nums",
					t === "red" && "text-red-600 dark:text-red-400",
					t === "amber" && "text-amber-600 dark:text-amber-400",
					t === "green" && "text-emerald-600 dark:text-emerald-400",
				)}
			>
				{value}
			</div>
			{sub && <div className="mt-1 text-xs text-muted-foreground">{sub}</div>}
		</div>
	);
	return to ? <Link to={to}>{inner}</Link> : inner;
};

export const Section = ({
	title,
	actions,
	children,
	className,
}: {
	title: ReactNode;
	actions?: ReactNode;
	children: ReactNode;
	className?: string;
}) => (
	<section className={cn("rounded-xl border bg-card", className)}>
		<div className="flex items-center justify-between gap-2 border-b px-4 py-3">
			<h2 className="font-semibold text-gray-900 dark:text-white">{title}</h2>
			{actions}
		</div>
		<div className="p-4">{children}</div>
	</section>
);

export const KeyValue = ({ rows }: { rows: Record<string, ReactNode> }) => (
	<dl className="grid grid-cols-[max-content_1fr] gap-x-6 gap-y-2 text-sm">
		{Object.entries(rows).map(([k, v]) => (
			<div key={k} className="contents">
				<dt className="text-muted-foreground">{k}</dt>
				<dd className="min-w-0 break-words">{v}</dd>
			</div>
		))}
	</dl>
);

export const ProgressBar = ({
	done,
	total,
	className,
}: {
	done: number;
	total: number;
	className?: string;
}) => {
	const pct = total > 0 ? Math.min(100, Math.round((done / total) * 100)) : 0;
	return (
		<div
			className={cn(
				"h-2 w-full overflow-hidden rounded-full bg-muted",
				className,
			)}
			role="progressbar"
			aria-valuenow={pct}
			aria-valuemin={0}
			aria-valuemax={100}
		>
			<div
				className="h-full rounded-full bg-ucr-blue dark:bg-ucr-gold transition-all"
				style={{ width: `${pct}%` }}
			/>
		</div>
	);
};

export const linkClass =
	"text-ucr-blue dark:text-ucr-yellow hover:underline font-medium";

/** Pill-style filter buttons (no Tabs component in the UI kit yet) */
export const FilterPills = <T extends string>({
	value,
	onChange,
	options,
}: {
	value: T;
	onChange: (v: T) => void;
	options: { value: T; label: string; count?: number }[];
}) => (
	<div className="flex flex-wrap gap-1.5">
		{options.map((o) => (
			<button
				key={o.value}
				type="button"
				onClick={() => onChange(o.value)}
				className={cn(
					"rounded-full border px-3 py-1 text-xs font-medium transition-colors",
					value === o.value
						? "border-foreground bg-foreground text-background"
						: "text-muted-foreground hover:bg-muted hover:text-foreground",
				)}
			>
				{o.label}
				{o.count !== undefined && (
					<span className="ml-1.5 opacity-70 tabular-nums">{o.count}</span>
				)}
			</button>
		))}
	</div>
);

/**
 * Tiny stand-in for toasts while actions are mocked. Shows what request the
 * button will send once it is wired up.
 */
export const useMockNotice = () => {
	const [msg, setMsg] = useState<string | null>(null);
	useEffect(() => {
		if (!msg) return;
		const t = setTimeout(() => setMsg(null), 5000);
		return () => clearTimeout(t);
	}, [msg]);
	const node = msg ? (
		<output className="fixed bottom-6 right-6 z-50 block max-w-md rounded-lg border bg-background p-3 text-sm shadow-xl">
			<div className="font-semibold">Not wired yet (mock)</div>
			<div className="mt-1 font-mono text-xs text-muted-foreground break-all">
				{msg}
			</div>
		</output>
	) : null;
	return [node, setMsg] as const;
};

/** Small toast for real actions: success or error text, hides after 5s. */
export const useNotice = () => {
	const [msg, setMsg] = useState<{ text: string; error?: boolean } | null>(
		null,
	);
	useEffect(() => {
		if (!msg) return;
		const t = setTimeout(() => setMsg(null), 5000);
		return () => clearTimeout(t);
	}, [msg]);
	const node = msg ? (
		<output
			className={cn(
				"fixed bottom-6 right-6 z-50 block max-w-md rounded-lg border bg-background p-3 text-sm shadow-xl",
				msg.error && "border-red-300 text-red-700 dark:text-red-300",
			)}
		>
			{msg.text}
		</output>
	) : null;
	const notify = (text: string, error = false) => setMsg({ text, error });
	return [node, notify] as const;
};

export const errorText = (e: unknown) =>
	e instanceof Error ? e.message : "Something went wrong";
