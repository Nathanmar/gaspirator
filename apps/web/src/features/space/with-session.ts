import { redirect } from "@tanstack/react-router";
import { toast } from "sonner";

import { loginSearch, type Space } from "@/features/auth/auth-guard";
import { SessionExpiredError } from "@/features/auth/authorized-request";

/** Runs a loader of a space; once the session has expired, goes back to the login of that space. */
export async function withSession<T>(
	space: Space,
	load: () => Promise<T>,
): Promise<T> {
	try {
		return await load();
	} catch (error) {
		if (error instanceof SessionExpiredError) {
			// The id keeps a single message when several loaders find the session expired at once.
			toast.info(error.message, { id: "session-expired" });
			throw redirect({ to: "/login", search: loginSearch(space) });
		}
		throw error;
	}
}
