import {
	Bell,
	Building2,
	CalendarDays,
	ChartBarBig,
	FileText,
	Home,
	ListOrdered,
	MessageCircle,
	Workflow,
} from "lucide-react";
import type { JSX } from "react";

interface Tab {
	name: string;
	link: string;
	icon: JSX.Element;
}

interface Collapsible {
	expand: boolean;
	tabs: Tab[];
}

type Tabs = Record<string, Collapsible>;

export const TABS: Tabs = {
	admin: {
		expand: true,
		tabs: [
			{ name: "Home", link: "/admin", icon: <Home /> },
			{
				name: "Organizations",
				link: "/admin/organizations",
				icon: <Building2 />,
			},
			{ name: "Events", link: "/admin/events", icon: <CalendarDays /> },
			{ name: "Raw Posts", link: "/admin/raw-posts", icon: <FileText /> },
			{ name: "Jobs", link: "/admin/jobs", icon: <Workflow /> },
			{ name: "Queue", link: "/admin/queue", icon: <ListOrdered /> },
			{ name: "Alerts", link: "/admin/alerts", icon: <Bell /> },
			{ name: "Messages", link: "/admin/messages", icon: <MessageCircle /> },
			{ name: "Statistics", link: "/admin/statistics", icon: <ChartBarBig /> },
		],
	},
};
