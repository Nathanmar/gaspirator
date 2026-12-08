import type { ChipTone } from "./admin-ui";
import type {
	BackOfficeLotStatus,
	BackOfficeReservationStatus,
	OrganizationStatus,
} from "./back-office-types";

export const ORGANIZATION_STATUSES: Record<
	OrganizationStatus,
	{ label: string; tone: ChipTone }
> = {
	active: { label: "Active", tone: "lime" },
	pending_review: { label: "À revérifier", tone: "warning" },
	suspended: { label: "Suspendue", tone: "danger" },
};

export const LOT_STATUSES: Record<
	BackOfficeLotStatus,
	{ label: string; tone: ChipTone }
> = {
	available: { label: "Disponible", tone: "lime" },
	reserved: { label: "Réservé", tone: "dark" },
	collected: { label: "Collecté", tone: "outline" },
	expired: { label: "Expiré", tone: "warning" },
	withdrawn: { label: "Retiré", tone: "danger" },
};

export const RESERVATION_STATUSES: Record<
	BackOfficeReservationStatus,
	{ label: string; tone: ChipTone }
> = {
	booked: { label: "À venir", tone: "lime" },
	collected: { label: "Collectée", tone: "outline" },
	cancelled: { label: "Annulée", tone: "warning" },
};
