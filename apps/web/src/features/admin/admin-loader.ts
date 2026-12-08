import { redirect } from "@tanstack/react-router";
import { z } from "zod";

import { getMe } from "@/features/auth/me";
import { withSession } from "@/features/space/with-session";

import { listPendingRegistrationRequests } from "./admin-api";
import { backOffice } from "./back-office";

export type AdminAccount = {
	firstname: string;
	lastname: string;
	email: string;
};

export function loadAdminAccount(): Promise<AdminAccount> {
	return withSession("admin", async () => {
		const me = await getMe();
		if (me.role !== "admin") throw redirect({ to: "/" });
		return { firstname: me.firstname, lastname: me.lastname, email: me.email };
	});
}

export function loadPendingRequests() {
	return withSession("admin", listPendingRegistrationRequests);
}

const organizationType = z.enum(["supplier", "association"]);
const optional = <T extends z.ZodType>(schema: T) =>
	schema.optional().catch(undefined);

export const requestsSearchSchema = z.object({
	type: optional(organizationType),
	q: optional(z.string()),
	sort: optional(z.enum(["oldest", "newest"])),
	// The request shown next to the list.
	request: optional(z.number().int()),
});
export type RequestsSearch = z.infer<typeof requestsSearchSchema>;

// MOCKED: the filters below are those of the back-office routes of the full contract.

export const organizationsSearchSchema = z.object({
	type: optional(organizationType),
	status: optional(z.enum(["active", "pending_review", "suspended"])),
	q: optional(z.string()),
});
export type OrganizationsSearch = z.infer<typeof organizationsSearchSchema>;

export const lotsSearchSchema = z.object({
	status: optional(
		z.enum(["available", "reserved", "collected", "expired", "withdrawn"]),
	),
});
export type LotsSearch = z.infer<typeof lotsSearchSchema>;

export const reservationsSearchSchema = z.object({
	status: optional(z.enum(["booked", "collected", "cancelled"])),
});
export type ReservationsSearch = z.infer<typeof reservationsSearchSchema>;

export type PlatformStats = {
	activeOrganizations: number;
	// Suspended, or waiting for a new check after a change of SIRET or RNA number.
	flaggedOrganizations: number;
	availableLots: number;
	upcomingReservations: number;
};

export async function loadPlatformStats(): Promise<PlatformStats> {
	const [active, suspended, toReview, lots, reservations] = await Promise.all([
		backOffice.listOrganizations({ status: "active" }),
		backOffice.listOrganizations({ status: "suspended" }),
		backOffice.listOrganizations({ status: "pending_review" }),
		backOffice.listLots({ status: "available" }),
		backOffice.listReservations({ status: "booked" }),
	]);
	return {
		activeOrganizations: active.meta.total,
		flaggedOrganizations: suspended.meta.total + toReview.meta.total,
		availableLots: lots.meta.total,
		upcomingReservations: reservations.meta.total,
	};
}
