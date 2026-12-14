import { useNavigate } from "@tanstack/react-router";
import type { Row } from "@tanstack/react-table";
import { MoreHorizontal, Trash2 } from "lucide-react";
import { useState } from "react";
import { useMockNotice } from "@/components/admin/shared";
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
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuSeparator,
	DropdownMenuShortcut,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

type DataTableRowActionsProps<TData> = {
	row: Row<TData>;
	entityType: "event" | "organization";
	detailRoute: string;
};

export function DataTableRowActions<TData>({
	row,
	entityType,
	detailRoute,
}: DataTableRowActionsProps<TData>) {
	const navigate = useNavigate();
	const data = row.original as {
		id: string;
		title?: string;
		name?: string;
		instagramHandle?: string;
	};
	const [confirmDelete, setConfirmDelete] = useState(false);
	const [notice, notify] = useMockNotice();
	const label = data.title ?? data.name ?? data.id;

	return (
		<>
			<DropdownMenu modal={false}>
				<DropdownMenuTrigger asChild>
					<Button
						variant="ghost"
						className="flex h-8 w-8 p-0 data-[state=open]:bg-muted"
					>
						<MoreHorizontal className="h-4 w-4" />
						<span className="sr-only">Open menu</span>
					</Button>
				</DropdownMenuTrigger>
				<DropdownMenuContent align="end" className="w-[180px]">
					<DropdownMenuItem
						onClick={() =>
							navigate({ to: detailRoute, params: { id: data.id } })
						}
					>
						View
					</DropdownMenuItem>
					<DropdownMenuItem
						onClick={() =>
							navigate({
								to: detailRoute,
								params: { id: data.id },
								search: { edit: true },
							})
						}
					>
						Edit
					</DropdownMenuItem>
					{entityType === "organization" ? (
						<>
							<DropdownMenuItem
								disabled={!data.instagramHandle}
								onClick={() =>
									window.open(
										`https://instagram.com/${data.instagramHandle}`,
										"_blank",
										"noopener",
									)
								}
							>
								Open Instagram
							</DropdownMenuItem>
							<DropdownMenuItem
								onClick={() =>
									notify(
										`POST /api/jobs ${JSON.stringify({ type: "instagram_scrape", params: { handles: [data.instagramHandle] } })}`,
									)
								}
							>
								Scrape now
							</DropdownMenuItem>
						</>
					) : (
						<DropdownMenuItem
							onClick={() =>
								notify(`reprocessEvent ${JSON.stringify({ id: data.id })}`)
							}
						>
							Re-run extraction
						</DropdownMenuItem>
					)}
					<DropdownMenuSeparator />
					<DropdownMenuItem
						variant="destructive"
						onClick={() => setConfirmDelete(true)}
					>
						Delete
						<DropdownMenuShortcut>
							<Trash2 size={16} />
						</DropdownMenuShortcut>
					</DropdownMenuItem>
				</DropdownMenuContent>
			</DropdownMenu>

			<Dialog open={confirmDelete} onOpenChange={setConfirmDelete}>
				<DialogContent>
					<DialogHeader>
						<DialogTitle>Delete this {entityType}?</DialogTitle>
						<DialogDescription>
							"{label}" will be removed from the database and the public site.
							This can't be undone.
						</DialogDescription>
					</DialogHeader>
					<DialogFooter>
						<Button variant="outline" onClick={() => setConfirmDelete(false)}>
							Cancel
						</Button>
						<Button
							variant="destructive"
							onClick={() => {
								notify(
									`${entityType === "event" ? "deleteEvent" : "deleteOrganization"} ${JSON.stringify({ id: data.id })}`,
								);
								setConfirmDelete(false);
							}}
						>
							Delete
						</Button>
					</DialogFooter>
				</DialogContent>
			</Dialog>
			{notice}
		</>
	);
}
