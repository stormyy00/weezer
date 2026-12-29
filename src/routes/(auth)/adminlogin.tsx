import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { ArrowLeft, LoaderCircle } from "lucide-react";
import { useEffect, useState } from "react";
import { FcGoogle } from "react-icons/fc";
import { z } from "zod";
import { CalendarFigure } from "@/components/admin/calendar-figure";
import { Button } from "@/components/ui/button";
import { SignInProvider } from "@/lib/signin";

const errorMessage = (code: string) => {
	if (code === "not_admin") {
		return "That account doesn't have admin access. Try another Google account, or ask an admin to add you.";
	}
	if (code === "access_denied") {
		return "Google sign-in was cancelled.";
	}
	return "Sign-in didn't go through. Please try again.";
};

export const Route = createFileRoute("/(auth)/adminlogin")({
	validateSearch: z.object({ error: z.string().optional().catch(undefined) }),
	beforeLoad: ({ context }) => {
		if (context.session?.user.role === "admin") {
			throw redirect({ to: "/admin" });
		}
	},
	component: RouteComponent,
});

function RouteComponent() {
	const { error } = Route.useSearch();
	const [pending, setPending] = useState(false);
	const [failed, setFailed] = useState(false);
	const message = failed
		? errorMessage("failed")
		: error && !pending
			? errorMessage(error)
			: null;

	// Coming back from Google with the back button can restore this page with the
	// button still disabled.
	useEffect(() => {
		const reset = () => setPending(false);
		window.addEventListener("pageshow", reset);
		return () => window.removeEventListener("pageshow", reset);
	}, []);

	const signIn = async () => {
		setPending(true);
		setFailed(false);
		const fail = () => {
			setPending(false);
			setFailed(true);
		};
		const { origin } = window.location;
		try {
			await SignInProvider("google", `${origin}/admin`, {
				errorCallbackURL: `${origin}/adminlogin`,
				onError: fail,
			});
		} catch {
			fail();
		}
	};

	return (
		<div className="grid min-h-svh bg-background lg:grid-cols-2">
			<div className="flex flex-col p-6 sm:p-10">
				<Link
					to="/"
					className="inline-flex w-fit items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
				>
					<ArrowLeft className="size-4" />
					Back to UCR Events
				</Link>

				<main className="flex flex-1 items-center justify-center py-12">
					<div className="w-full max-w-sm">
						<h1 className="text-2xl font-semibold tracking-tight">
							Sign in to admin
						</h1>
						<p className="mt-2 text-sm text-muted-foreground">
							For UCR Events admins. Manage events, organizations, and scraper
							jobs.
						</p>

						<Button
							type="button"
							variant="outline"
							size="lg"
							onClick={signIn}
							disabled={pending}
							aria-busy={pending}
							className="mt-8 w-full cursor-pointer"
						>
							{pending ? (
								<LoaderCircle className="animate-spin" />
							) : (
								<FcGoogle className="size-[18px]" />
							)}
							{pending ? "Opening Google…" : "Continue with Google"}
						</Button>

						<p
							role="alert"
							className="mt-4 text-sm text-red-600 empty:hidden dark:text-red-400"
						>
							{message}
						</p>
					</div>
				</main>
			</div>

			<div className="hidden items-center justify-center bg-(--figure-plate) p-12 [--figure-plate:var(--ucr-blue)] dark:[--figure-plate:#141827] lg:flex">
				<CalendarFigure className="max-w-xl" />
			</div>
		</div>
	);
}
