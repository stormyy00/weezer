import { useState } from "react";
import { type Table } from "@tanstack/react-table";
import {
	CheckCircle2,
	Clock,
	Instagram,
	RotateCcw,
	Trash2,
	XCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import {
	Tooltip,
	TooltipContent,
	TooltipTrigger,
} from "@/components/ui/tooltip";
import { DataTableBulkActions as BulkActionsToolbar } from "@/components/admin/table/bulk-actions";
import { useMockNotice } from "@/components/admin/shared";

type Entity = "event" | "organization";

type DataTableBulkActionsProps<TData> = {
	table: Table<TData>;
	entity: Entity;
};

type Action = {
	id: string;
	label: string;
	icon: typeof Trash2;
	destructive?: boolean;
};

const ACTIONS: Record<Entity, Action[]> = {
	organization: [
		{ id: "approve", label: "Approve (active)", icon: CheckCircle2 },
		{ id: "pending", label: "Mark pending", icon: Clock },
		{ id: "reject", label: "Reject", icon: XCircle },
		{ id: "scrape", label: "Scrape Instagram now", icon: Instagram },
		{ id: "delete", label: "Delete", icon: Trash2, destructive: true },
	],
	event: [
		{ id: "reprocess", label: "Re-run LLM extraction", icon: RotateCcw },
		{ id: "delete", label: "Delete", icon: Trash2, destructive: true },
	],
};

/**
 * Bulk actions for the admin tables. Mocked for now: each action shows the
 * request it will send. Wire to changeOrganizationStatus / deleteEvent /
 * deleteOrganization (already exist in src/fn) and to the scraper in Part 2.
 */
const DataTableBulkActions = <TData extends { id: string }>({
	table,
	entity,
}: DataTableBulkActionsProps<TData>) => {
	const [confirm, setConfirm] = useState<Action | null>(null);
	const [notice, notify] = useMockNotice();
	const selectedRows = table.getFilteredSelectedRowModel().rows;
	const ids = selectedRows.map((r) => r.original.id);

	const run = (a: Action) => {
		notify(`${entity}:${a.id} ${JSON.stringify({ ids })}`);
		table.resetRowSelection();
	};

	return (
		<>
			<BulkActionsToolbar table={table} entityName={entity}>
				{ACTIONS[entity].map((a) => (
					<Tooltip key={a.id}>
						<TooltipTrigger asChild>
							<Button
								variant={a.destructive ? "destructive" : "outline"}
								size="icon"
								onClick={() =>
									a.destructive || a.id === "scrape" ? setConfirm(a) : run(a)
								}
								className="size-8"
								aria-label={a.label}
							>
								<a.icon />
							</Button>
						</TooltipTrigger>
						<TooltipContent>
							<p>{a.label}</p>
						</TooltipContent>
					</Tooltip>
				))}
			</BulkActionsToolbar>

			<Dialog open={!!confirm} onOpenChange={(o) => !o && setConfirm(null)}>
				<DialogContent>
					<DialogHeader>
						<DialogTitle>
							{confirm?.label} {ids.length} {entity}
							{ids.length === 1 ? "" : "s"}?
						</DialogTitle>
						<DialogDescription>
							{confirm?.destructive
								? "This can't be undone."
								: "This starts an Instagram scrape job for the selected organizations."}
						</DialogDescription>
					</DialogHeader>
					<DialogFooter>
						<Button variant="outline" onClick={() => setConfirm(null)}>
							Cancel
						</Button>
						<Button
							variant={confirm?.destructive ? "destructive" : "default"}
							onClick={() => {
								if (confirm) run(confirm);
								setConfirm(null);
							}}
						>
							{confirm?.label}
						</Button>
					</DialogFooter>
				</DialogContent>
			</Dialog>
			{notice}
		</>
	);
};

export default DataTableBulkActions;
