import type { Reservation } from "@/features/association/association-api";

import { soonReservation } from "./association";

// Tests of the pickups run on 3 November 2026 at 14:20 in Lyon, during the pickup window of
// `availableLot` (14:00 to 16:00).
export const PICKUP_NOW = new Date("2026-11-03T13:20:00Z");

const { lot, association } = soonReservation;

// The reservations of `availableLot` (12 of its 30 portions), as its supplier gets them: without
// the pickup codes.
export const restosBooking = {
	id: 3,
	lot,
	association,
	quantity: 8,
	pickup_at: "2026-11-03T14:15:00Z",
	status: "booked",
	created_at: "2026-11-02T10:00:00Z",
	collected_at: null,
} as const satisfies Reservation;

export const groceryBooking = {
	id: 5,
	lot,
	association: {
		...association,
		id: 8,
		name: "Épicerie solidaire de la Croix-Rousse",
		contact_phone: "04 78 00 00 02",
	},
	quantity: 2,
	pickup_at: "2026-11-03T13:30:00Z",
	status: "booked",
	created_at: "2026-11-02T11:00:00Z",
	collected_at: null,
} as const satisfies Reservation;

export const collectedBooking = {
	id: 2,
	lot,
	association: {
		...association,
		id: 9,
		name: "Secours populaire Lyon 3",
		contact_phone: "04 78 00 00 03",
	},
	quantity: 2,
	pickup_at: "2026-11-03T13:00:00Z",
	status: "collected",
	created_at: "2026-11-02T09:30:00Z",
	collected_at: "2026-11-03T13:05:00Z",
} as const satisfies Reservation;

/** `GET /lots/41/reservations`: most recently booked first. */
export const lotReservations = [
	groceryBooking,
	restosBooking,
	collectedBooking,
];
