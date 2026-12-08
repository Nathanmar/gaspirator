import type {
	Address,
	OrganizationType,
	RegistrationRequest,
	SupplierType,
} from "@/features/auth/auth-api";
import { formatAddress } from "@/lib/format";
import { SUPPLIER_TYPE_LABELS } from "@/lib/labels";

import { Chip } from "./admin-ui";

export type Applicant = {
	type: OrganizationType;
	name: string;
	legal_id: string;
	supplier_type: SupplierType | null;
	address?: Address | null;
	contact_phone: string;
};

/** The organization a request is for: a supplier or an association, never both. */
export function applicantOf(request: RegistrationRequest): Applicant {
	if (request.supplier) return { type: "supplier", ...request.supplier };
	if (request.association) {
		return { type: "association", supplier_type: null, ...request.association };
	}
	throw new Error(`Registration request ${request.id} names no organization`);
}

export const byOldest = (a: RegistrationRequest, b: RegistrationRequest) =>
	a.created_at.localeCompare(b.created_at);

export const ORGANIZATION_TYPE_LABELS: Record<OrganizationType, string> = {
	supplier: "Fournisseur",
	association: "Association",
};

export function TypeChip({ type }: { type: OrganizationType }) {
	return (
		<Chip tone={type === "supplier" ? "lime" : "dark"}>
			{ORGANIZATION_TYPE_LABELS[type]}
		</Chip>
	);
}

/** "Fournisseur · Cantine", or "Association". */
export function organizationKind(
	type: OrganizationType,
	supplierType: SupplierType | null,
): string {
	return supplierType
		? `${ORGANIZATION_TYPE_LABELS[type]} · ${SUPPLIER_TYPE_LABELS[supplierType]}`
		: ORGANIZATION_TYPE_LABELS[type];
}

/**
 * The public register page of the organization, to check it exists: a SIRET opens its
 * establishment; an RNA number has no page of its own and is searched.
 */
export function registryUrl(legalId: string): string {
	return /^\d{14}$/.test(legalId)
		? `https://annuaire-entreprises.data.gouv.fr/etablissement/${legalId}`
		: `https://annuaire-entreprises.data.gouv.fr/rechercher?terme=${encodeURIComponent(legalId)}`;
}

export function mapUrl(address: Address): string {
	return `https://www.openstreetmap.org/search?query=${encodeURIComponent(formatAddress(address))}`;
}
