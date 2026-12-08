// The API types of the front are written by hand: nothing would tell if one drifted from the
// contract. `pnpm check-types` regenerates `contract.gen.ts` from `openapi.yaml`, then these checks
// stop the compilation as soon as a type no longer matches its schema: a field renamed, removed,
// added or of another type. The failing line names the type.

import type {
	Reservation,
	SupplierProfile,
	SupplierSearchResult,
} from "@/features/association/association-api";
import type {
	Address,
	Association,
	AssociationCreate,
	AssociationSummary,
	AuthTokens,
	GeoPoint,
	LoginRequest,
	Me,
	RegistrationRequest,
	RegistrationRequestCreate,
	Supplier,
	SupplierCreate,
	SupplierSummary,
} from "@/features/auth/auth-api";
import type {
	Allergen,
	Lot,
	LotCategory,
	LotCreate,
	LotStatus,
	LotSummary,
	QuantityUnit,
	Storage,
} from "@/features/lots/lots-api";
import type { PickupConfirmation } from "@/features/supplier/supplier-api";

import type { Page } from "./api-client";
import type { components } from "./contract.gen";

type Schema = components["schemas"];

type SameKeys<A, B> = [keyof A] extends [keyof B]
	? [keyof B] extends [keyof A]
		? true
		: false
	: false;

/** Each type accepts the other, and both have the same fields. */
type Matches<A, B> = [A] extends [B]
	? [B] extends [A]
		? SameKeys<A, B>
		: false
	: false;

type Check<T extends true> = T;

export type ContractChecks = [
	Check<Matches<Address, Schema["Address"]>>,
	Check<Matches<GeoPoint, Schema["GeoPoint"]>>,
	Check<Matches<SupplierSummary, Schema["SupplierSummary"]>>,
	Check<Matches<Supplier, Schema["Supplier"]>>,
	Check<Matches<SupplierProfile, Schema["SupplierProfile"]>>,
	Check<Matches<SupplierSearchResult, Schema["SupplierSearchResult"]>>,
	Check<Matches<AssociationSummary, Schema["AssociationSummary"]>>,
	Check<Matches<Association, Schema["Association"]>>,
	Check<Matches<SupplierCreate, Schema["SupplierCreate"]>>,
	Check<Matches<AssociationCreate, Schema["AssociationCreate"]>>,
	Check<
		Matches<RegistrationRequestCreate, Schema["RegistrationRequestCreate"]>
	>,
	Check<Matches<RegistrationRequest, Schema["RegistrationRequest"]>>,
	Check<Matches<LoginRequest, Schema["LoginRequest"]>>,
	Check<Matches<AuthTokens, Schema["AuthTokens"]>>,
	Check<Matches<Me, Schema["Me"]>>,
	Check<Matches<LotCategory, Schema["LotCategory"]>>,
	Check<Matches<QuantityUnit, Schema["QuantityUnit"]>>,
	Check<Matches<Storage, Schema["Storage"]>>,
	Check<Matches<Allergen, Schema["Allergen"]>>,
	Check<Matches<LotStatus, Schema["LotStatus"]>>,
	Check<Matches<LotSummary, Schema["LotSummary"]>>,
	Check<Matches<Lot, Schema["Lot"]>>,
	Check<Matches<LotCreate, Schema["LotCreate"]>>,
	Check<Matches<Reservation, Schema["Reservation"]>>,
	Check<Matches<Page<never>["meta"], Schema["PageMeta"]>>,
	Check<Matches<PickupConfirmation, Schema["PickupConfirmation"]>>,
];
