import { createFileRoute } from "@tanstack/react-router";
import Landing from "@/components/home/landing";

export const Route = createFileRoute("/")({ component: App });

function App() {
	return <Landing />;
}
