import { Link, useLocation } from "@tanstack/react-router";
import { Fragment } from "react";
import Search from "@/components/search";
import {
	Breadcrumb,
	BreadcrumbItem,
	BreadcrumbLink,
	BreadcrumbList,
	BreadcrumbPage,
	BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Separator } from "@/components/ui/separator";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { useTheme } from "@/hooks/use-theme";
import { Button } from "../ui/button";
import { MoonIcon, SunIcon } from "../ui/icons";
import NotificationsBell from "./notifications-bell";
import DashboardSidebar from "./sidebar/sidebar";

/** "raw-posts" -> "Raw posts"; long ids are shortened instead of title-cased. */
const crumbLabel = (segment: string) => {
	if (/^[0-9a-f]{8}-[0-9a-f-]{27}$/i.test(segment)) {
		return <span className="font-mono text-xs">{segment.slice(0, 8)}</span>;
	}
	if (/\d/.test(segment)) {
		return <span className="font-mono text-xs">{segment}</span>;
	}
	const words = segment.replace(/-/g, " ");
	return words.charAt(0).toUpperCase() + words.slice(1);
};

const DashboardLayout = ({ children }: { children: React.ReactNode }) => {
	const { pathname } = useLocation();
	const { theme, setTheme } = useTheme();
	const pathSegments = pathname.split("/").filter((segment) => segment);

	const relevantSegments =
		pathSegments[0] === "admin" ? pathSegments.slice(1) : pathSegments;

	return (
		<SidebarProvider>
			<DashboardSidebar pathname={pathname} />
			<SidebarInset className="bg-background overflow-auto">
				<header className="flex h-16 shrink-0 items-center gap-2 transition-[width,height] ease-linear group-has-[[data-collapsible=icon]]/sidebar-wrapper:h-12">
					<div className="flex items-center gap-2 justify-between w-full px-4 ">
						{/* <SidebarTrigger className="-ml-1" /> */}
						<Separator orientation="vertical" className="mr-2 h-4" />
						<Breadcrumb className="w-full">
							<BreadcrumbList>
								<BreadcrumbItem>
									<BreadcrumbLink asChild>
										<Link to="/admin">Admin</Link>
									</BreadcrumbLink>
								</BreadcrumbItem>
								{relevantSegments.length > 0 && <BreadcrumbSeparator />}
								{relevantSegments.map((segment, index) => {
									const href = `/admin/${relevantSegments
										.slice(0, index + 1)
										.join("/")}`;
									const isLast = index === relevantSegments.length - 1;
									return (
										<Fragment key={href}>
											<BreadcrumbItem>
												{isLast ? (
													<BreadcrumbPage>{crumbLabel(segment)}</BreadcrumbPage>
												) : (
													<BreadcrumbLink asChild>
														<Link to={href}>{crumbLabel(segment)}</Link>
													</BreadcrumbLink>
												)}
											</BreadcrumbItem>
											{!isLast && <BreadcrumbSeparator />}
										</Fragment>
									);
								})}
							</BreadcrumbList>
						</Breadcrumb>
						<Search />
						<div className="flex gap-2">
							<NotificationsBell />
							<Button
								variant="ghost"
								onClick={() => setTheme(theme === "light" ? "dark" : "light")}
							>
								{theme === "light" ? <SunIcon /> : <MoonIcon />}
							</Button>
							<Button
								asChild
								size="sm"
								variant="outline"
								className="border-ucr-blue/40 text-ucr-blue hover:bg-ucr-blue/10 dark:border-ucr-gold/40 dark:text-ucr-yellow"
							>
								<Link to="/admin/statistics">Reports</Link>
							</Button>
							<Button
								asChild
								size="sm"
								variant="outline"
								className="bg-ucr-blue border-ucr-blue/40 text-white hover:text-white hover:bg-ucr-blue/80 dark:border-ucr-gold/40 dark:text-black dark:bg-ucr-gold/90 dark:hover:bg-ucr-gold"
							>
								<Link to="/admin/jobs">Check Jobs</Link>
							</Button>
						</div>
					</div>
				</header>
				{children}
			</SidebarInset>
		</SidebarProvider>
	);
};

export default DashboardLayout;
