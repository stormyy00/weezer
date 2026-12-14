import { AlertTriangle, Bot, Globe, Instagram, RotateCcw } from "lucide-react";
import { type ReactNode, useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

/**
 * Launch panel for scraper jobs. Each card opens a dialog that collects the
 * job params. `onLaunch` receives the body for the scraper's
 * POST /api/jobs { type, params } (see weezer-rest-scraper README, "Jobs").
 */

export type LaunchRequest = {
	type: "instagram" | "highlanderlink" | "pipeline" | "retry";
	params: Record<string, unknown>;
};

export type LaunchQueueCounts = {
	pending: number;
	failed: number;
	rate_limited: number;
};

const primary =
	"bg-ucr-blue text-white hover:bg-ucr-blue/90 dark:bg-ucr-gold dark:text-black dark:hover:bg-ucr-gold/90";

const LaunchCard = ({
	icon,
	title,
	description,
	onClick,
}: {
	icon: ReactNode;
	title: string;
	description: string;
	onClick: () => void;
}) => (
	<button
		type="button"
		onClick={onClick}
		className="group flex flex-col items-start gap-2 rounded-xl border bg-card p-4 text-left transition-colors hover:border-ucr-blue/50 dark:hover:border-ucr-gold/50"
	>
		<div className="rounded-lg bg-ucr-blue/10 p-2 text-ucr-blue dark:bg-ucr-gold/15 dark:text-ucr-yellow">
			{icon}
		</div>
		<div className="font-semibold">{title}</div>
		<div className="text-xs text-muted-foreground">{description}</div>
	</button>
);

const Field = ({
	label,
	children,
	hint,
}: {
	label: string;
	children: ReactNode;
	hint?: string;
}) => (
	<div className="flex flex-col gap-1.5">
		<Label>{label}</Label>
		{children}
		{hint && <p className="text-xs text-muted-foreground">{hint}</p>}
	</div>
);

const CheckRow = ({
	checked,
	onChange,
	label,
	hint,
}: {
	checked: boolean;
	onChange: (v: boolean) => void;
	label: string;
	hint?: string;
}) => {
	const id = useId();
	return (
		<div className="flex items-start gap-2 text-sm">
			<Checkbox
				id={id}
				checked={checked}
				onCheckedChange={(v) => onChange(!!v)}
				className="mt-0.5"
			/>
			<label htmlFor={id} className="cursor-pointer">
				{label}
				{hint && (
					<span className="block text-xs text-muted-foreground">{hint}</span>
				)}
			</label>
		</div>
	);
};

// ============================================
// Instagram
// ============================================

const InstagramDialog = ({
	open,
	onOpenChange,
	onLaunch,
}: {
	open: boolean;
	onOpenChange: (o: boolean) => void;
	onLaunch: (r: LaunchRequest) => void;
}) => {
	const [mode, setMode] = useState<"handles" | "all">("handles");
	const [handles, setHandles] = useState("");
	const [maxPosts, setMaxPosts] = useState(3);
	const [daysBack, setDaysBack] = useState(7);
	const [runPipeline, setRunPipeline] = useState(true);
	const [confirming, setConfirming] = useState(false);

	const parsed = handles
		.split(/[\s,]+/)
		.map((h) => h.replace(/^@/, "").trim())
		.filter(Boolean);

	const submit = () => {
		if (mode === "all" && !confirming) {
			setConfirming(true);
			return;
		}
		onLaunch({
			type: "instagram",
			params: {
				...(mode === "all" ? {} : { handles: parsed }),
				max_posts: maxPosts,
				days_back: daysBack,
				run_pipeline: runPipeline,
			},
		});
		setConfirming(false);
		onOpenChange(false);
	};

	return (
		<Dialog
			open={open}
			onOpenChange={(o) => {
				setConfirming(false);
				onOpenChange(o);
			}}
		>
			<DialogContent className="sm:max-w-lg">
				<DialogHeader>
					<DialogTitle>Instagram scrape</DialogTitle>
					<DialogDescription>
						Fetch recent posts from Instagram into raw posts, then optionally
						run the LLM pipeline on them.
					</DialogDescription>
				</DialogHeader>

				{confirming ? (
					<div className="flex gap-3 rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-700 dark:bg-amber-900/20 dark:text-amber-100">
						<AlertTriangle className="size-5 shrink-0" />
						<div>
							<div className="font-semibold">
								Scrape every approved profile?
							</div>
							<p className="mt-1">
								This runs against every approved organization with a handle and
								can take 30+ minutes. If Instagram rate limits the run, it
								pauses at that profile and resumes on its own after 15, 30, then
								60 minutes.
							</p>
						</div>
					</div>
				) : (
					<div className="flex flex-col gap-4">
						<div className="grid grid-cols-2 gap-2">
							{(["handles", "all"] as const).map((m) => (
								<button
									key={m}
									type="button"
									onClick={() => setMode(m)}
									className={cn(
										"rounded-lg border p-3 text-left text-sm",
										mode === m
											? "border-ucr-blue bg-ucr-blue/5 dark:border-ucr-gold dark:bg-ucr-gold/10"
											: "hover:bg-muted",
									)}
								>
									<div className="font-medium">
										{m === "handles" ? "Specific handles" : "All approved orgs"}
									</div>
									<div className="text-xs text-muted-foreground">
										{m === "handles"
											? "One or more @handles"
											: "Default full scrape"}
									</div>
								</button>
							))}
						</div>
						{mode === "handles" && (
							<Field
								label="Handles"
								hint={
									parsed.length
										? `${parsed.length} handle${parsed.length > 1 ? "s" : ""}: ${parsed.map((h) => `@${h}`).join(", ")}`
										: "Separate with commas, spaces, or new lines."
								}
							>
								<Textarea
									value={handles}
									onChange={(e) => setHandles(e.target.value)}
									placeholder="@ucrasa, @ucr_acm"
									rows={3}
								/>
							</Field>
						)}
						<div className="grid grid-cols-2 gap-3">
							<Field label="Max posts per handle">
								<Input
									type="number"
									min={1}
									max={20}
									value={maxPosts}
									onChange={(e) => setMaxPosts(Number(e.target.value))}
								/>
							</Field>
							<Field label="Days back">
								<Input
									type="number"
									min={1}
									max={60}
									value={daysBack}
									onChange={(e) => setDaysBack(Number(e.target.value))}
								/>
							</Field>
						</div>
						<CheckRow
							checked={runPipeline}
							onChange={setRunPipeline}
							label="Run LLM pipeline right after"
							hint="Otherwise posts wait in the queue for the next pipeline run."
						/>
					</div>
				)}

				<DialogFooter>
					<Button
						variant="outline"
						onClick={() =>
							confirming ? setConfirming(false) : onOpenChange(false)
						}
					>
						{confirming ? "Back" : "Cancel"}
					</Button>
					<Button
						className={primary}
						disabled={mode === "handles" && parsed.length === 0}
						onClick={submit}
					>
						{confirming
							? "Yes, scrape all"
							: mode === "all"
								? "Continue"
								: "Start scrape"}
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
};

// ============================================
// HighlanderLink
// ============================================

const HighlanderLinkDialog = ({
	open,
	onOpenChange,
	onLaunch,
}: {
	open: boolean;
	onOpenChange: (o: boolean) => void;
	onLaunch: (r: LaunchRequest) => void;
}) => {
	const [newOrgs, setNewOrgs] = useState(true);
	const [missingInstagram, setMissingInstagram] = useState(false);
	const [missingProfileUrl, setMissingProfileUrl] = useState(false);
	const nothing = !newOrgs && !missingInstagram && !missingProfileUrl;

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent className="sm:max-w-lg">
				<DialogHeader>
					<DialogTitle>HighlanderLink discovery</DialogTitle>
					<DialogDescription>
						Scrape the HighlanderLink directory for organizations. New orgs with
						an Instagram handle are approved; the rest land as pending.
					</DialogDescription>
				</DialogHeader>
				<div className="flex flex-col gap-4">
					<CheckRow
						checked={newOrgs}
						onChange={setNewOrgs}
						label="Save new organizations"
						hint="Name, bio, category, socials, and logo (uploaded to R2)."
					/>
					<CheckRow
						checked={missingInstagram}
						onChange={setMissingInstagram}
						label="Backfill missing Instagram handles"
						hint="Re-scrapes profiles of existing orgs that have no handle yet."
					/>
					<CheckRow
						checked={missingProfileUrl}
						onChange={setMissingProfileUrl}
						label="Backfill missing HighlanderLink profile URLs"
						hint="Matches existing orgs by name."
					/>
				</div>
				<DialogFooter>
					<Button variant="outline" onClick={() => onOpenChange(false)}>
						Cancel
					</Button>
					<Button
						className={primary}
						disabled={nothing}
						onClick={() => {
							onLaunch({
								type: "highlanderlink",
								params: {
									discover_new: newOrgs,
									rescrape_missing: [
										...(missingInstagram ? ["instagram"] : []),
										...(missingProfileUrl ? ["profile_url"] : []),
									],
								},
							});
							onOpenChange(false);
						}}
					>
						Start discovery
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
};

// ============================================
// LLM pipeline
// ============================================

const PipelineDialog = ({
	open,
	onOpenChange,
	onLaunch,
	pending,
}: {
	open: boolean;
	onOpenChange: (o: boolean) => void;
	onLaunch: (r: LaunchRequest) => void;
	pending: number | null;
}) => {
	const [all, setAll] = useState(false);
	const [batch, setBatch] = useState(25);
	const [retry, setRetry] = useState(true);

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent className="sm:max-w-lg">
				<DialogHeader>
					<DialogTitle>LLM pipeline</DialogTitle>
					<DialogDescription>
						OCR + LLM extraction on pending raw posts.
						{pending !== null && <> {pending} posts are pending right now.</>}
					</DialogDescription>
				</DialogHeader>
				<div className="flex flex-col gap-4">
					<CheckRow
						checked={all}
						onChange={setAll}
						label="Process the whole queue"
						hint="Runs batches until nothing is pending."
					/>
					{!all && (
						<Field label="Batch size">
							<Input
								type="number"
								min={1}
								max={200}
								value={batch}
								onChange={(e) => setBatch(Number(e.target.value))}
							/>
						</Field>
					)}
					<CheckRow
						checked={retry}
						onChange={setRetry}
						label="Retry failed and rate-limited posts at the end"
					/>
				</div>
				<DialogFooter>
					<Button variant="outline" onClick={() => onOpenChange(false)}>
						Cancel
					</Button>
					<Button
						className={primary}
						onClick={() => {
							onLaunch({
								type: "pipeline",
								params: {
									whole_queue: all,
									batch_size: batch,
									retry_failed: retry,
								},
							});
							onOpenChange(false);
						}}
					>
						Run pipeline
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
};

// ============================================
// Panel
// ============================================

export const LaunchPanel = ({
	onLaunch,
	queue,
}: {
	onLaunch: (r: LaunchRequest) => void;
	queue?: LaunchQueueCounts | null;
}) => {
	const [open, setOpen] = useState<null | "ig" | "hl" | "llm">(null);
	return (
		<>
			<div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
				<LaunchCard
					icon={<Instagram className="size-5" />}
					title="Instagram scrape"
					description="Specific handles, or every approved org."
					onClick={() => setOpen("ig")}
				/>
				<LaunchCard
					icon={<Globe className="size-5" />}
					title="HighlanderLink discovery"
					description="Find new orgs or fill in chosen fields."
					onClick={() => setOpen("hl")}
				/>
				<LaunchCard
					icon={<Bot className="size-5" />}
					title="LLM pipeline"
					description="Extract events from pending raw posts."
					onClick={() => setOpen("llm")}
				/>
				<LaunchCard
					icon={<RotateCcw className="size-5" />}
					title="Retry failed posts"
					description={
						queue
							? `${queue.failed} failed · ${queue.rate_limited} rate limited`
							: "Failed and rate-limited posts."
					}
					onClick={() => onLaunch({ type: "retry", params: {} })}
				/>
			</div>
			<InstagramDialog
				open={open === "ig"}
				onOpenChange={(o) => setOpen(o ? "ig" : null)}
				onLaunch={onLaunch}
			/>
			<HighlanderLinkDialog
				open={open === "hl"}
				onOpenChange={(o) => setOpen(o ? "hl" : null)}
				onLaunch={onLaunch}
			/>
			<PipelineDialog
				open={open === "llm"}
				onOpenChange={(o) => setOpen(o ? "llm" : null)}
				onLaunch={onLaunch}
				pending={queue?.pending ?? null}
			/>
		</>
	);
};
