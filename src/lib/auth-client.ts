import { jwtClient, lastLoginMethodClient } from "better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";

export const authClient = createAuthClient({
	plugins: [lastLoginMethodClient(), jwtClient()],
});

export const { useSession, signIn, signOut, getLastUsedLoginMethod } =
	authClient;
