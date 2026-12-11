/** Organization table filters. Status values match organizations.status. */
export const ORG_FILTERS = [
	{
		columnId: "status",
		title: "Status",
		options: [
			{ label: "Active", value: "1" },
			{ label: "Pending", value: "0" },
			{ label: "Rejected", value: "-1" },
		],
	},
	{
		columnId: "hasInstagram",
		title: "Instagram",
		options: [
			{ label: "Has handle", value: "yes" },
			{ label: "Missing", value: "no" },
		],
	},
];

/** Event table filters. */
export const EVENT_FILTERS = [
	{
		columnId: "when",
		title: "When",
		options: [
			{ label: "Upcoming", value: "upcoming" },
			{ label: "Past", value: "past" },
			{ label: "No date", value: "tbd" },
		],
	},
];

/** @deprecated kept for older imports; use ORG_FILTERS / EVENT_FILTERS */
export const FILTERS = ORG_FILTERS;

export const callTypes = new Map<any, string>([
	["active", "bg-teal-100/30 text-teal-900 dark:text-teal-200 border-teal-200"],
	["inactive", "bg-neutral-300/40 border-neutral-300"],
	["banned", "bg-sky-200/40 text-sky-900 dark:text-sky-100 border-sky-300"],
	[
		"suspended",
		"bg-destructive/10 dark:bg-destructive/50 text-destructive dark:text-primary border-destructive/10",
	],
]);

export const roles = [
	{
		label: "Approved",
		value: 1,
	},
	{
		label: "Pending",
		value: 0,
	},
	{
		label: "Rejected",
		value: -1,
	},
] as const;
