import { Link } from "@tanstack/react-router";
import { Building2, CalendarDays, FileText, Workflow } from "lucide-react";
import type { ReactNode } from "react";
import { linkClass } from "@/components/admin/shared";

type Kind = "event" | "organization" | "raw_post" | "job";

const icons = {
	event: CalendarDays,
	organization: Building2,
	raw_post: FileText,
	job: Workflow,
};

/** Link to the admin detail page for any entity the scraper touches. */
export const EntityLink = ({
	kind,
	id,
	children,
	icon = false,
}: {
	kind: Kind;
	id: string;
	children: ReactNode;
	icon?: boolean;
}) => {
	const Icon = icons[kind];
	const content = (
		<span className="inline-flex items-center gap-1.5">
			{icon && <Icon className="size-3.5 shrink-0" />}
			{children}
		</span>
	);
	switch (kind) {
		case "event":
			return (
				<Link to="/admin/events/$id" params={{ id }} className={linkClass}>
					{content}
				</Link>
			);
		case "organization":
			return (
				<Link
					to="/admin/organizations/$id"
					params={{ id }}
					className={linkClass}
				>
					{content}
				</Link>
			);
		case "raw_post":
			return (
				<Link to="/admin/raw-posts/$id" params={{ id }} className={linkClass}>
					{content}
				</Link>
			);
		case "job":
			return (
				<Link to="/admin/jobs/$id" params={{ id }} className={linkClass}>
					{content}
				</Link>
			);
	}
};
