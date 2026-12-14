import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Bell } from "lucide-react";
import { useState } from "react";
import { FilterPills, SeverityDot, timeAgo } from "@/components/admin/shared";
import { Button } from "@/components/ui/button";
import {
	Popover,
	PopoverContent,
	PopoverTrigger,
} from "@/components/ui/popover";
import { getAdminAlerts } from "@/fn/jobs";
import { cn } from "@/lib/utils";

type Filter = "all" | "unread";

/** Header bell: unread count + latest scraper alerts (jobs finished/failed, rate limits). */
const NotificationsBell = () => {
	const [filter, setFilter] = useState<Filter>("all");
	const [open, setOpen] = useState(false);
	const { data } = useQuery({
		queryKey: ["admin-alerts"],
		queryFn: () => getAdminAlerts({ data: {} }),
		refetchInterval: 30_000,
	});
	const alerts = data ?? [];
	const unread = alerts.filter((a) => !a.read).length;
	const shown = alerts.filter((a) => filter === "all" || !a.read).slice(0, 6);

	return (
		<Popover open={open} onOpenChange={setOpen}>
			<PopoverTrigger asChild>
				<Button
					size="sm"
					variant="outline"
					className="relative"
					aria-label={`Notifications (${unread} unread)`}
				>
					<Bell size={16} />
					{unread > 0 && (
						<span className="absolute -right-1.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">
							{unread > 99 ? "99+" : unread}
						</span>
					)}
				</Button>
			</PopoverTrigger>
			<PopoverContent align="end" className="w-96 p-0">
				<div className="flex items-center justify-between border-b px-3 py-2">
					<span className="text-sm font-semibold">Notifications</span>
					<FilterPills<Filter>
						value={filter}
						onChange={setFilter}
						options={[
							{ value: "all", label: "All" },
							{ value: "unread", label: "Unread", count: unread },
						]}
					/>
				</div>
				<div className="max-h-96 divide-y overflow-y-auto">
					{shown.map((a) => (
						<Link
							key={a.id}
							to="/admin/alerts"
							search={{ id: a.id }}
							onClick={() => setOpen(false)}
							className={cn(
								"flex gap-2.5 px-3 py-2.5 hover:bg-muted",
								!a.read && "bg-ucr-blue/5 dark:bg-ucr-gold/5",
							)}
						>
							<SeverityDot severity={a.severity} />
							<div className="-mt-1 min-w-0">
								<div className={cn("text-sm", !a.read && "font-semibold")}>
									{a.title}
								</div>
								<div className="truncate text-xs text-muted-foreground">
									{a.message}
								</div>
								<div className="text-[11px] text-muted-foreground">
									{timeAgo(a.at)}
								</div>
							</div>
						</Link>
					))}
					{shown.length === 0 && (
						<p className="p-6 text-center text-sm text-muted-foreground">
							Nothing here.
						</p>
					)}
				</div>
				<Link
					to="/admin/alerts"
					onClick={() => setOpen(false)}
					className="block border-t px-3 py-2 text-center text-sm font-medium text-ucr-blue hover:bg-muted dark:text-ucr-yellow"
				>
					View all alerts
				</Link>
			</PopoverContent>
		</Popover>
	);
};

export default NotificationsBell;
