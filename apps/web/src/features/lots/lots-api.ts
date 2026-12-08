import type { SupplierSummary } from "@/features/auth/auth-api";
import { authorizedRequest } from "@/features/auth/authorized-request";
import type { Page } from "@/lib/api-client";

// Enums of the API contract (`openapi.yaml`), in the order the form shows them.

export const LOT_CATEGORIES = [
	"prepared_meal",
	"fresh_produce",
	"dairy",
	"meat_fish",
	"bakery",
	"dry_goods",
	"beverages",
	"other_food",
] as const;

export const QUANTITY_UNITS = ["portions", "kg", "pieces"] as const;

export const STORAGES = ["ambient", "refrigerated", "frozen"] as const;

// The 14 allergens food labels must declare.
export const ALLERGENS = [
	"gluten",
	"crustaceans",
	"eggs",
	"fish",
	"peanuts",
	"soybeans",
	"milk",
	"nuts",
	"celery",
	"mustard",
	"sesame",
	"sulphites",
	"lupin",
	"molluscs",
] as const;

export type LotCategory = (typeof LOT_CATEGORIES)[number];
export type QuantityUnit = (typeof QUANTITY_UNITS)[number];
export type Storage = (typeof STORAGES)[number];
export type Allergen = (typeof ALLERGENS)[number];
export type LotStatus = "available" | "reserved" | "collected" | "expired";

export type LotSummary = {
	id: number;
	title: string;
	unit: QuantityUnit;
	divisible: boolean;
	use_by_date: string;
	storage: Storage;
	pickup_start: string;
	pickup_end: string;
	supplier: SupplierSummary;
};

export type Lot = LotSummary & {
	category: LotCategory;
	quantity: number;
	remaining_quantity: number;
	allergens: Allergen[];
	status: LotStatus;
	created_at: string;
};

export type LotCreate = {
	title: string;
	category: LotCategory;
	quantity: number;
	unit: QuantityUnit;
	divisible: boolean;
	use_by_date: string;
	allergens: Allergen[];
	storage: Storage;
	pickup_start: string;
	pickup_end: string;
};

/** `POST /lots`: the lot is published as `available`. */
export function createLot(lot: LotCreate): Promise<Lot> {
	return authorizedRequest("/lots", { method: "POST", body: lot });
}

/** `GET /lots/{id}`: a lot as it stands now, with what is left of it. */
export function getLot(id: number): Promise<Lot> {
	return authorizedRequest(`/lots/${id}`, { method: "GET" });
}

/** `GET /me/lots`: the supplier's lots, most recently published first. */
export function listMyLots({
	per_page,
}: {
	per_page?: number;
} = {}): Promise<Page<Lot>> {
	const query = per_page
		? `?${new URLSearchParams({ per_page: String(per_page) })}`
		: "";
	return authorizedRequest(`/me/lots${query}`, { method: "GET" });
}
