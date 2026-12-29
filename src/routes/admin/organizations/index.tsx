import { createFileRoute } from "@tanstack/react-router";
import Dashboard from "@/components/admin/organizations";

export const Route = createFileRoute("/admin/organizations/")({
	component: RouteComponent,
});

function RouteComponent() {
	return <Dashboard />;
}
