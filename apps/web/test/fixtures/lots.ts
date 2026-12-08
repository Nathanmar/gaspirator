import type { LotFormValues } from "@/features/lots/lot-schema";
import type { Lot, LotCreate } from "@/features/lots/lots-api";

import { canteen } from "./association";

// Tests run on 2 November 2026 at 10:00 in Lyon (09:00 UTC, winter time: UTC+1).
export const NOW = new Date("2026-11-02T09:00:00Z");

/** The publish form, filled in as a supplier would. */
export const lotFormValues: LotFormValues = {
	title: "Hachis parmentier",
	category: "prepared_meal",
	quantity: "30",
	unit: "portions",
	divisible: true,
	use_by_date: "2026-11-04",
	allergens: ["milk", "gluten"],
	storage: "refrigerated",
	pickup_start: "2026-11-03T14:00",
	pickup_end: "2026-11-03T16:00",
};

/** Body of `POST /lots` for `lotFormValues`: Lyon times sent in UTC. */
export const lotCreate: LotCreate = {
	title: "Hachis parmentier",
	category: "prepared_meal",
	quantity: 30,
	unit: "portions",
	divisible: true,
	use_by_date: "2026-11-04",
	allergens: ["milk", "gluten"],
	storage: "refrigerated",
	pickup_start: "2026-11-03T13:00:00.000Z",
	pickup_end: "2026-11-03T15:00:00.000Z",
};

// 12 portions already booked by an association.
export const availableLot: Lot = {
	id: 41,
	supplier: canteen,
	title: "Hachis parmentier",
	category: "prepared_meal",
	quantity: 30,
	remaining_quantity: 18,
	unit: "portions",
	divisible: true,
	use_by_date: "2026-11-04",
	allergens: ["milk", "gluten"],
	storage: "refrigerated",
	pickup_start: "2026-11-03T13:00:00Z",
	pickup_end: "2026-11-03T15:00:00Z",
	status: "available",
	created_at: "2026-11-02T08:30:00Z",
};

export const reservedLot: Lot = {
	...availableLot,
	id: 39,
	title: "Yaourts nature",
	category: "dairy",
	quantity: 24,
	remaining_quantity: 0,
	unit: "pieces",
	divisible: false,
	allergens: ["milk"],
	status: "reserved",
	created_at: "2026-11-01T16:00:00Z",
};

export const expiredLot: Lot = {
	...availableLot,
	id: 35,
	title: "Pain de campagne",
	category: "bakery",
	quantity: 3.5,
	remaining_quantity: 3.5,
	unit: "kg",
	use_by_date: "2026-10-30",
	allergens: ["gluten"],
	storage: "ambient",
	pickup_start: "2026-10-30T15:00:00Z",
	pickup_end: "2026-10-30T17:00:00Z",
	status: "expired",
	created_at: "2026-10-29T10:00:00Z",
};
