import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import DashboardLayout from "@/components/admin/layout";
import { getServerSession } from "@/fn/auth";
import { SearchProvider } from "@/hooks/use-search";
import { authMiddleware, isAdmin } from "@/middleware/auth";

export const Route = createFileRoute("/admin")({
	component: RouteComponent,
	// Runs on the first load (server) and on every client-side navigation into
	// /admin, so the layout never renders for a signed-out or non-admin user.
	beforeLoad: async () => {
		const session = await getServerSession();
		if (!session) {
			throw redirect({ to: "/adminlogin" });
		}
		if (session.user.role !== "admin") {
			throw redirect({ to: "/adminlogin", search: { error: "not_admin" } });
		}
		return { user: session.user };
	},
	server: {
		middleware: [authMiddleware, isAdmin],
	},
});

function RouteComponent() {
	return (
		<SearchProvider>
			<DashboardLayout>
				<Outlet />
			</DashboardLayout>
		</SearchProvider>
	);
}
