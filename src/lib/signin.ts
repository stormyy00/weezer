import type { ErrorContext } from "better-auth/react";
import { signIn } from "./auth-client";

export const SignInProvider = async (
	provider: string,
	callbackURL: string,
	options: {
		/** Where the provider sends people back when sign-in fails or is cancelled. */
		errorCallbackURL?: string;
		onError?: (ctx: ErrorContext) => void;
	} = {},
) =>
	await signIn.social(
		{
			provider,
			callbackURL,
			errorCallbackURL: options.errorCallbackURL,
		},
		{
			onError:
				options.onError ??
				((ctx: ErrorContext) => {
					alert(ctx.error.message ?? "Something went wrong.");
				}),
		},
	);
