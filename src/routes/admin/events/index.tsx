import { createFileRoute } from "@tanstack/react-router";
import Dashboard from "@/components/admin/events";

export const Route = createFileRoute("/admin/events/")({
	component: RouteComponent,
});

function RouteComponent() {
	return <Dashboard />;
}
