import { useQuery } from "@tanstack/react-query";
import {
	type ColumnFiltersState,
	getCoreRowModel,
	getFacetedRowModel,
	getFacetedUniqueValues,
	getFilteredRowModel,
	getPaginationRowModel,
	getSortedRowModel,
	type PaginationState,
	type SortingState,
	useReactTable,
	type VisibilityState,
} from "@tanstack/react-table";
import { useState } from "react";
import DataTableBulkActions from "@/components/admin/table/actions";
import DataTable from "@/components/admin/table/data-table";
import DataTablePagination from "@/components/admin/table/pagination";
import { OrgPreview } from "@/components/admin/table/row-previews";
import DataTableToolbar from "@/components/admin/table/toolbar";
import { ORG_FILTERS } from "@/data/table/filters";
import {
	type Organization,
	organizationColumns,
} from "@/data/table/organization";
import { getOrganizationsAdmin } from "@/fn/organization";
import { cn } from "@/lib/utils";

const Dashboard = () => {
	// Always call the hook (React rules), but may not use the data
	// Comment out the line below when testing with mock data to avoid API calls
	const [rowSelection, setRowSelection] = useState({});
	const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({
		hasInstagram: false,
	});
	const [sorting, setSorting] = useState<SortingState>([]);
	const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
	const [pagination, setPagination] = useState<PaginationState>({
		pageIndex: 0,
		pageSize: 10,
	});

	const { data, isLoading, error } = useQuery<Organization[]>({
		queryKey: ["admin-organizations"],
		queryFn: async (): Promise<Organization[]> => {
			return await getOrganizationsAdmin();
		},
	});

	const table = useReactTable({
		data: data || [],
		columns: organizationColumns,
		enableRowSelection: true,
		enableFilters: true,
		onPaginationChange: setPagination,
		onRowSelectionChange: setRowSelection,
		onSortingChange: setSorting,
		onColumnFiltersChange: setColumnFilters,
		onColumnVisibilityChange: setColumnVisibility,
		getCoreRowModel: getCoreRowModel(),
		getFilteredRowModel: getFilteredRowModel(),
		getSortedRowModel: getSortedRowModel(),
		getPaginationRowModel: getPaginationRowModel(),
		getFacetedRowModel: getFacetedRowModel(),
		getFacetedUniqueValues: getFacetedUniqueValues(),
		state: {
			sorting,
			pagination,
			rowSelection,
			columnFilters,
			columnVisibility,
		},
	});

	return (
		<div
			className={cn(
				'max-sm:has-[div[role="toolbar"]]:mb-16',
				"flex flex-1 flex-col gap-4 p-4",
			)}
		>
			<DataTableToolbar
				table={table}
				searchPlaceholder="Filter by name..."
				searchKey="name"
				filters={ORG_FILTERS}
			/>
			<div className="overflow-hidden rounded-lg border">
				<DataTable
					table={table}
					isLoading={isLoading}
					isError={error}
					renderExpanded={(row) => <OrgPreview org={row.original} />}
				/>
			</div>
			<DataTablePagination table={table} className="mt-auto" />
			<DataTableBulkActions table={table} entity="organization" />
		</div>
	);
};

export default Dashboard;
