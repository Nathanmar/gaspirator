import type { Reservation } from "@/features/association/association-api";
import { authorizedRequest } from "@/features/auth/authorized-request";

/** `PickupConfirmation`: the 6-digit code the association shows when it collects the lot. */
export type PickupConfirmation = { pickup_code: string };

/** `GET /lots/{id}/reservations`: who booked the lot, most recent first, without the codes. */
export function listLotReservations(
	lotId: number,
): Promise<{ data: Reservation[] }> {
	return authorizedRequest(`/lots/${lotId}/reservations`, { method: "GET" });
}

/**
 * `POST /reservations/{id}/confirm`: 422 for a wrong code, 429 once 5 wrong codes in a row have
 * blocked it for 15 minutes, 409 if it was already collected.
 */
export function confirmReservation(
	id: number,
	confirmation: PickupConfirmation,
): Promise<Reservation> {
	return authorizedRequest(`/reservations/${id}/confirm`, {
		method: "POST",
		body: confirmation,
	});
}
