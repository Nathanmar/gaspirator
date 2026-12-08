import { redirect } from "@tanstack/react-router";
import { toast } from "sonner";

import type { OrganizationType } from "@/features/auth/auth-api";
import { SessionExpiredError } from "@/features/auth/authorized-request";

/** Runs a loader of a space; once the session has expired, goes back to the login of that space. */
export async function withSession<T>(
	role: OrganizationType,
	load: () => Promise<T>,
): Promise<T> {
	try {
		return await load();
	} catch (error) {
		if (error instanceof SessionExpiredError) {
			// The id keeps a single message when several loaders find the session expired at once.
			toast.info(error.message, { id: "session-expired" });
			throw redirect({ to: "/login", search: { role } });
		}
		throw error;
	}
}
