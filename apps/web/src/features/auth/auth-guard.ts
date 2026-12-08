import { redirect } from "@tanstack/react-router";

import type { OrganizationType } from "./auth-api";
import { useAuthStore } from "./auth-store";

/** A logged-in area: the space of a supplier or of an association, or the admin back-office. */
export type Space = OrganizationType | "admin";

/** Search params of the login page for a space: the back-office uses the plain login page. */
export function loginSearch(space: Space): { role?: OrganizationType } {
	return space === "admin" ? {} : { role: space };
}

/** `beforeLoad` of the pages of a space: a visitor goes to the login page of that space. */
export function requireLogin(space: Space) {
	if (!useAuthStore.getState().tokens) {
		throw redirect({ to: "/login", search: loginSearch(space) });
	}
}

/** `beforeLoad` of the login and registration routes: a logged-in user goes to the home page. */
export function redirectIfLoggedIn() {
	if (useAuthStore.getState().tokens) throw redirect({ to: "/" });
}
