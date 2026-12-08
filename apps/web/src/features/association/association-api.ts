import type {
	AssociationSummary,
	SupplierSummary,
} from "@/features/auth/auth-api";
import { authorizedRequest } from "@/features/auth/authorized-request";
import type { Lot, LotSummary } from "@/features/lots/lots-api";
import type { Page } from "@/lib/api-client";

export type SupplierProfile = SupplierSummary & {
	available_lots_count: number;
};

export type SupplierSearchResult = SupplierProfile & { distance_km: number };

export type Reservation = {
	id: number;
	lot: LotSummary;
	association: AssociationSummary;
	quantity: number;
	pickup_at: string;
	status: "booked" | "collected";
	// Only sent to the association that booked the lot.
	pickup_code?: string;
	created_at: string;
	collected_at: string | null;
};

/**
 * `ReservationCreate`: the quantity of a divisible lot, left out for an indivisible one (booked
 * whole), and a pickup time inside the lot's window.
 */
export type ReservationCreate = { quantity?: number; pickup_at: string };

/** `GET /suppliers`: suppliers with at least one available lot, nearest first. */
export function searchSuppliers({
	radius_km,
}: {
	radius_km: number;
}): Promise<Page<SupplierSearchResult>> {
	const query = new URLSearchParams({ radius_km: String(radius_km) });
	return authorizedRequest(`/suppliers?${query}`, { method: "GET" });
}

/** `GET /me/reservations`: most recently booked first, with their pickup codes. */
export function listMyReservations({
	per_page,
}: {
	per_page?: number;
} = {}): Promise<Page<Reservation>> {
	const query = per_page
		? `?${new URLSearchParams({ per_page: String(per_page) })}`
		: "";
	return authorizedRequest(`/me/reservations${query}`, { method: "GET" });
}

/** `GET /reservations/{id}`: the association that booked it also gets the pickup code. */
export function getReservation(id: number): Promise<Reservation> {
	return authorizedRequest(`/reservations/${id}`, { method: "GET" });
}

export function getSupplier(id: number): Promise<SupplierProfile> {
	return authorizedRequest(`/suppliers/${id}`, { method: "GET" });
}

/** `GET /suppliers/{id}/lots`: only the lots that can still be booked. */
export function listSupplierLots(id: number): Promise<{ data: Lot[] }> {
	return authorizedRequest(`/suppliers/${id}/lots`, { method: "GET" });
}

/** `POST /lots/{id}/reservations`: 409 if what is left no longer allows it. */
export function createReservation(
	lotId: number,
	reservation: ReservationCreate,
): Promise<Reservation> {
	return authorizedRequest(`/lots/${lotId}/reservations`, {
		method: "POST",
		body: reservation,
	});
}
