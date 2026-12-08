import { ApiError, NetworkError } from "@/lib/api-client";

import type { Me } from "./auth-api";
import { authorizedRequest, SessionExpiredError } from "./authorized-request";

export function getMe(): Promise<Me> {
	return authorizedRequest<Me>("/me", { method: "GET" });
}

/** Where a user lands once logged in: the space of their organization, or the back-office. */
export function homePath(
	me: Me,
): "/association" | "/supplier" | "/admin" | "/" {
	if (me.association) return "/association";
	if (me.supplier) return "/supplier";
	if (me.role === "admin") return "/admin";
	return "/";
}

/** Space of the logged-in user; the home page if their profile fails to load, the login page once the session has expired. */
export async function landingPath(): Promise<
	"/association" | "/supplier" | "/" | "/login"
> {
	try {
		return homePath(await getMe());
	} catch (error) {
		if (error instanceof SessionExpiredError) return "/login";
		if (error instanceof ApiError || error instanceof NetworkError) return "/";
		throw error;
	}
}
