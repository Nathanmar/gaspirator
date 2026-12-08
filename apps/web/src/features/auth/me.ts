import type { Me } from "./auth-api";
import { authorizedRequest } from "./authorized-request";

export function getMe(): Promise<Me> {
	return authorizedRequest<Me>("/me", { method: "GET" });
}

/** Where a user lands once logged in: the space of their organization. Admins have none yet. */
export function homePath(me: Me): "/association" | "/supplier" | "/" {
	if (me.association) return "/association";
	if (me.supplier) return "/supplier";
	return "/";
}
