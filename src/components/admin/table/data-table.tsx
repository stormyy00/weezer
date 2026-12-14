import {
	flexRender,
	type Row,
	type Table as TableType,
} from "@tanstack/react-table";
import {
	ArrowDownIcon,
	ArrowUpDown,
	ArrowUpIcon,
	ChevronRight,
	EyeClosed,
} from "lucide-react";
import { Fragment, type ReactNode, useState } from "react";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";

interface TableProps<TData> {
	table: TableType<TData>;
	isLoading?: boolean;
	isError?: Error | null | boolean;
	/** When set, clicking a row opens this panel under it. */
	renderExpanded?: (row: Row<TData>) => ReactNode;
}

type ColumnMeta = {
	className?: string;
	thClassName?: string;
	tdClassName?: string;
};

/** Clicks on these inside a row keep their own behavior and don't toggle it. */
const INTERACTIVE =
	"a, button, input, label, select, textarea, [role='checkbox'], [role='menuitem'], [data-no-expand]";

const DataTable = <TData,>({
	table,
	isLoading,
	isError,
	renderExpanded,
}: TableProps<TData>) => {
	const [expanded, setExpanded] = useState<Record<string, boolean>>({});
	const expandable = Boolean(renderExpanded);
	const columns = table.getVisibleLeafColumns().length + (expandable ? 1 : 0);
	const { rows } = table.getRowModel();
	const toggle = (id: string) => setExpanded((e) => ({ ...e, [id]: !e[id] }));

	const message = (body: ReactNode) => (
		<TableRow>
			<TableCell colSpan={columns} className="h-64">
				<div className="flex h-full flex-col items-center justify-center text-center text-sm text-muted-foreground">
					{body}
				</div>
			</TableCell>
		</TableRow>
	);

	return (
		<Table>
			<TableHeader>
				{table.getHeaderGroups().map(({ id, headers }) => (
					<TableRow key={id} className="bg-muted/40 hover:bg-muted/40">
						{expandable && <TableHead className="w-8 px-2" />}
						{headers.map(
							({ id, colSpan, column, getContext, isPlaceholder }) => {
								const meta = column.columnDef.meta as ColumnMeta | undefined;
								const label = isPlaceholder
									? null
									: flexRender(column.columnDef.header, getContext());
								const sorted = column.getIsSorted();
								return (
									<TableHead
										key={id}
										colSpan={colSpan}
										className={cn(
											"h-9 text-xs font-medium text-muted-foreground",
											meta?.className,
											meta?.thClassName,
										)}
										aria-sort={
											sorted === "asc"
												? "ascending"
												: sorted === "desc"
													? "descending"
													: undefined
										}
									>
										{column.id !== "select" && column.getCanSort() ? (
											<button
												type="button"
												onClick={column.getToggleSortingHandler()}
												className="-mx-1 inline-flex items-center gap-1 rounded px-1 py-0.5 transition-colors hover:text-foreground"
											>
												{label}
												{sorted === "asc" ? (
													<ArrowUpIcon className="size-3" />
												) : sorted === "desc" ? (
													<ArrowDownIcon className="size-3" />
												) : (
													<ArrowUpDown className="size-3 opacity-40" />
												)}
											</button>
										) : (
											label
										)}
									</TableHead>
								);
							},
						)}
					</TableRow>
				))}
			</TableHeader>
			<TableBody>
				{isLoading
					? message("Loading…")
					: isError
						? message(
								<>
									<EyeClosed className="mb-2 size-5" />
									Couldn't load this data.
								</>,
							)
						: rows.length === 0
							? message(
									<>
										<span>No results.</span>
										<span className="mt-1">Try changing the filters.</span>
									</>,
								)
							: rows.map((row) => {
									const open = expandable && !!expanded[row.id];
									return (
										<Fragment key={row.id}>
											<TableRow
												data-state={
													row.getIsSelected() ? "selected" : undefined
												}
												aria-expanded={expandable ? open : undefined}
												onClick={
													expandable
														? (e) => {
																if (
																	(e.target as HTMLElement).closest(INTERACTIVE)
																)
																	return;
																toggle(row.id);
															}
														: undefined
												}
												className={cn(
													expandable && "cursor-pointer",
													open && "border-b-0 bg-muted/30",
												)}
											>
												{expandable && (
													<TableCell className="w-8 px-2">
														<button
															type="button"
															onClick={() => toggle(row.id)}
															aria-label={open ? "Collapse row" : "Expand row"}
															aria-expanded={open}
															className="flex size-6 items-center justify-center rounded text-muted-foreground hover:bg-muted hover:text-foreground"
														>
															<ChevronRight
																className={cn(
																	"size-4 transition-transform",
																	open && "rotate-90",
																)}
															/>
														</button>
													</TableCell>
												)}
												{row.getVisibleCells().map((cell) => {
													const meta = cell.column.columnDef.meta as
														| ColumnMeta
														| undefined;
													return (
														<TableCell
															key={cell.id}
															className={cn(meta?.className, meta?.tdClassName)}
														>
															{flexRender(
																cell.column.columnDef.cell,
																cell.getContext(),
															)}
														</TableCell>
													);
												})}
											</TableRow>
											{open && renderExpanded && (
												<TableRow className="bg-muted/30 hover:bg-muted/30">
													<TableCell colSpan={columns} className="p-0">
														<div className="border-l-2 border-foreground/20 px-4 py-4 pl-12 whitespace-normal">
															{renderExpanded(row)}
														</div>
													</TableCell>
												</TableRow>
											)}
										</Fragment>
									);
								})}
			</TableBody>
		</Table>
	);
};

export default DataTable;
