// Schemas of the back-office routes (US-08) in the full API contract, `openapi.yml` on the
// `feat/contract` branch. The API does not serve these routes yet: `back-office-mock.ts` stands in.

import type {
	Address,
	GeoPoint,
	OrganizationType,
	SupplierType,
} from "@/features/auth/auth-api";
import type {
	Allergen,
	LotCategory,
	LotStatus,
	QuantityUnit,
	Storage,
} from "@/features/lots/lots-api";
import type { Page } from "@/lib/api-client";

export type OrganizationStatus = "active" | "pending_review" | "suspended";

export type OrganizationSummary = {
	id: number;
	type: OrganizationType;
	name: string;
	supplier_type: SupplierType | null;
	address: Address;
	location: GeoPoint;
	contact_phone: string;
};

export type Organization = OrganizationSummary & {
	legal_id: string;
	opening_hours: string | null;
	status: OrganizationStatus;
	suspension_reason: string | null;
	created_at: string;
};

export type Member = {
	id: number;
	email: string;
	firstname: string;
	lastname: string;
	role: "manager" | "member";
	joined_at: string;
};

export type OrganizationDetail = Organization & { members: Member[] };

// The full contract adds `withdrawn` (removed by an admin) to the statuses of the lite one.
export type BackOfficeLotStatus = LotStatus | "withdrawn";

export type BackOfficeLot = {
	id: number;
	supplier: OrganizationSummary;
	title: string;
	description: string | null;
	category: LotCategory;
	quantity: number;
	remaining_quantity: number;
	unit: QuantityUnit;
	divisible: boolean;
	use_by_date: string;
	allergens: Allergen[];
	storage: Storage;
	pickup_start: string;
	pickup_end: string;
	status: BackOfficeLotStatus;
	created_at: string;
};

export type BackOfficeReservationStatus = "booked" | "collected" | "cancelled";

// The admin never gets the pickup code.
export type BackOfficeReservation = {
	id: number;
	lot: Omit<
		BackOfficeLot,
		| "description"
		| "category"
		| "quantity"
		| "remaining_quantity"
		| "allergens"
		| "status"
		| "created_at"
	>;
	association: OrganizationSummary;
	quantity: number;
	pickup_at: string;
	status: BackOfficeReservationStatus;
	created_at: string;
	collected_at: string | null;
	cancelled_at: string | null;
};

export type OrganizationFilters = {
	type?: OrganizationType;
	status?: OrganizationStatus;
	q?: string;
};

/** The back-office routes of the full contract, one method per route. */
export type BackOfficeApi = {
	listOrganizations(filters?: OrganizationFilters): Promise<Page<Organization>>;
	getOrganization(id: number): Promise<OrganizationDetail>;
	suspendOrganization(id: number, reason: string): Promise<Organization>;
	reactivateOrganization(id: number): Promise<Organization>;
	listLots(filters?: {
		status?: BackOfficeLotStatus;
	}): Promise<Page<BackOfficeLot>>;
	withdrawLot(id: number, reason: string): Promise<BackOfficeLot>;
	listReservations(filters?: {
		status?: BackOfficeReservationStatus;
	}): Promise<Page<BackOfficeReservation>>;
};
