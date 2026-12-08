// MOCKED: stands in for the back-office routes of the full contract, which the API does not serve
// yet. Each instance keeps its own data in memory and applies the rules the contract describes.

import { ApiError, type Page } from "@/lib/api-client";
import { matchesSearch } from "@/lib/search";

import type {
	BackOfficeApi,
	BackOfficeLot,
	BackOfficeReservation,
	Member,
	Organization,
	OrganizationDetail,
	OrganizationSummary,
} from "./back-office-types";

type StoredLot = Omit<BackOfficeLot, "supplier"> & { supplierId: number };
type StoredReservation = Omit<BackOfficeReservation, "lot" | "association"> & {
	lotId: number;
	associationId: number;
};

const HOUR = 3_600_000;
const DAY = 24 * HOUR;

function seed(now: Date) {
	// Days from now (negative: in the past), at the given UTC hour.
	const at = (days: number, hour = 9) => {
		const date = new Date(now.getTime() + days * DAY);
		date.setUTCHours(hour, 0, 0, 0);
		return date.toISOString();
	};
	const day = (days: number) => at(days).slice(0, 10);
	const member = (
		id: number,
		firstname: string,
		lastname: string,
		role: Member["role"],
		joinedDaysAgo: number,
	): Member => ({
		id,
		email: `${firstname}.${lastname}@example.org`
			.toLowerCase()
			.normalize("NFD")
			.replace(/\p{M}/gu, ""),
		firstname,
		lastname,
		role,
		joined_at: at(-joinedDaysAgo),
	});

	const organizations: OrganizationDetail[] = [
		{
			id: 101,
			type: "supplier",
			name: "Restaurant scolaire Jean-Jaurès",
			supplier_type: "canteen",
			address: {
				street: "145 avenue Jean-Jaurès",
				postal_code: "75019",
				city: "Paris",
			},
			location: { latitude: 48.8867, longitude: 2.3786 },
			contact_phone: "01 42 00 01 01",
			legal_id: "21750001900019",
			opening_hours: "Du lundi au vendredi, de 14 h à 16 h",
			status: "active",
			suspension_reason: null,
			created_at: at(-60),
			members: [
				member(1, "Sophie", "Laurent", "manager", 60),
				member(2, "Paul", "Girard", "member", 20),
			],
		},
		{
			id: 102,
			type: "supplier",
			name: "Centre hospitalier Paris-Est",
			supplier_type: "hospital",
			address: {
				street: "4 rue de la Chine",
				postal_code: "75020",
				city: "Paris",
			},
			location: { latitude: 48.8686, longitude: 2.4006 },
			contact_phone: "01 40 30 00 00",
			legal_id: "26750002000014",
			opening_hours: "Tous les jours, de 10 h à 12 h",
			status: "active",
			suspension_reason: null,
			created_at: at(-45),
			members: [member(3, "Thomas", "Petit", "manager", 45)],
		},
		{
			id: 103,
			type: "supplier",
			name: "Supermarché Bio Bastille",
			supplier_type: "supermarket",
			address: {
				street: "18 rue de la Roquette",
				postal_code: "75011",
				city: "Paris",
			},
			location: { latitude: 48.8545, longitude: 2.3714 },
			contact_phone: "01 43 00 00 03",
			legal_id: "51234567800021",
			opening_hours: null,
			status: "active",
			suspension_reason: null,
			created_at: at(-30),
			members: [member(4, "Julie", "Roux", "manager", 30)],
		},
		{
			id: 104,
			type: "supplier",
			name: "Cuisine centrale du 20e",
			supplier_type: "canteen",
			address: {
				street: "62 rue des Pyrénées",
				postal_code: "75020",
				city: "Paris",
			},
			location: { latitude: 48.8604, longitude: 2.4007 },
			contact_phone: "01 43 00 00 04",
			legal_id: "21750004000027",
			opening_hours: "Du lundi au vendredi, de 13 h 30 à 15 h",
			// SIRET changed by its manager: waits for a new validation.
			status: "pending_review",
			suspension_reason: null,
			created_at: at(-90),
			members: [member(5, "Ahmed", "Haddad", "manager", 90)],
		},
		{
			id: 105,
			type: "supplier",
			name: "Restaurant d'entreprise Bercy",
			supplier_type: "other",
			address: {
				street: "12 quai de Bercy",
				postal_code: "75012",
				city: "Paris",
			},
			location: { latitude: 48.8366, longitude: 2.38 },
			contact_phone: "01 43 00 00 05",
			legal_id: "79876543200015",
			opening_hours: null,
			status: "suspended",
			suspension_reason:
				"Lots publiés après leur date limite de consommation, à plusieurs reprises.",
			created_at: at(-75),
			members: [member(6, "Claire", "Fontaine", "manager", 75)],
		},
		{
			id: 201,
			type: "association",
			name: "Les Restos solidaires du 11e",
			supplier_type: null,
			address: {
				street: "5 rue Saint-Maur",
				postal_code: "75011",
				city: "Paris",
			},
			location: { latitude: 48.8597, longitude: 2.3815 },
			contact_phone: "01 48 00 00 11",
			legal_id: "W751000011",
			opening_hours: "Du mardi au samedi, de 9 h à 18 h",
			status: "active",
			suspension_reason: null,
			created_at: at(-50),
			members: [
				member(7, "Nadia", "Cherif", "manager", 50),
				member(8, "Lucas", "Bernard", "member", 12),
			],
		},
		{
			id: 202,
			type: "association",
			name: "Entraide Ménilmontant",
			supplier_type: null,
			address: {
				street: "40 rue de Ménilmontant",
				postal_code: "75020",
				city: "Paris",
			},
			location: { latitude: 48.867, longitude: 2.3858 },
			contact_phone: "01 48 00 00 22",
			legal_id: "W751000022",
			opening_hours: null,
			status: "active",
			suspension_reason: null,
			created_at: at(-40),
			members: [member(9, "Yanis", "Mercier", "manager", 40)],
		},
		{
			id: 203,
			type: "association",
			name: "Épicerie solidaire Charonne",
			supplier_type: null,
			address: {
				street: "90 rue de Charonne",
				postal_code: "75011",
				city: "Paris",
			},
			location: { latitude: 48.854, longitude: 2.3838 },
			contact_phone: "01 48 00 00 33",
			legal_id: "W751000033",
			opening_hours: null,
			status: "suspended",
			suspension_reason: "Justificatif d'habilitation manquant.",
			created_at: at(-35),
			members: [member(10, "Élodie", "Garnier", "manager", 35)],
		},
		{
			id: 204,
			type: "association",
			name: "Banque alimentaire de l'Est parisien",
			supplier_type: null,
			address: {
				street: "15 rue des Vignoles",
				postal_code: "75020",
				city: "Paris",
			},
			location: { latitude: 48.8547, longitude: 2.4004 },
			contact_phone: "01 48 00 00 44",
			legal_id: "W751000044",
			opening_hours: "Du lundi au vendredi, de 8 h à 12 h",
			status: "active",
			suspension_reason: null,
			created_at: at(-80),
			members: [member(11, "Marc", "Dubois", "manager", 80)],
		},
	];

	const lot = (
		fields: Omit<StoredLot, "pickup_start" | "pickup_end" | "use_by_date"> & {
			pickupDay: number;
			pickupHours: [number, number];
			useByDay: number;
		},
	): StoredLot => {
		const { pickupDay, pickupHours, useByDay, ...rest } = fields;
		return {
			...rest,
			use_by_date: day(useByDay),
			pickup_start: at(pickupDay, pickupHours[0]),
			pickup_end: at(pickupDay, pickupHours[1]),
		};
	};

	const lots: StoredLot[] = [
		lot({
			id: 301,
			supplierId: 101,
			title: "Hachis parmentier",
			description: "Préparé ce midi, en barquettes de 10 portions.",
			category: "prepared_meal",
			quantity: 30,
			remaining_quantity: 18,
			unit: "portions",
			divisible: true,
			useByDay: 2,
			allergens: ["milk"],
			storage: "refrigerated",
			pickupDay: 1,
			pickupHours: [13, 15],
			status: "available",
			created_at: at(-1, 11),
		}),
		lot({
			id: 302,
			supplierId: 102,
			title: "Compotes de pommes",
			description: null,
			category: "other_food",
			quantity: 48,
			remaining_quantity: 48,
			unit: "pieces",
			divisible: true,
			useByDay: 10,
			allergens: [],
			storage: "ambient",
			pickupDay: 1,
			pickupHours: [8, 10],
			status: "available",
			created_at: at(-1, 8),
		}),
		lot({
			id: 303,
			supplierId: 103,
			title: "Fruits et légumes de saison",
			description: "Invendus du jour, à trier.",
			category: "fresh_produce",
			quantity: 12,
			remaining_quantity: 0,
			unit: "kg",
			divisible: true,
			useByDay: 3,
			allergens: [],
			storage: "ambient",
			pickupDay: 1,
			pickupHours: [15, 18],
			status: "reserved",
			created_at: at(-2, 16),
		}),
		lot({
			id: 304,
			supplierId: 101,
			title: "Lasagnes",
			description: null,
			category: "prepared_meal",
			quantity: 20,
			remaining_quantity: 0,
			unit: "portions",
			divisible: true,
			useByDay: -2,
			allergens: ["gluten", "milk"],
			storage: "refrigerated",
			pickupDay: -3,
			pickupHours: [13, 15],
			status: "collected",
			created_at: at(-4, 11),
		}),
		lot({
			id: 305,
			supplierId: 103,
			title: "Pain de campagne",
			description: null,
			category: "bakery",
			quantity: 6,
			remaining_quantity: 6,
			unit: "kg",
			divisible: true,
			useByDay: -1,
			allergens: ["gluten"],
			storage: "ambient",
			pickupDay: -2,
			pickupHours: [17, 19],
			status: "expired",
			created_at: at(-3, 15),
		}),
		lot({
			id: 306,
			supplierId: 105,
			title: "Salades composées",
			description: null,
			category: "prepared_meal",
			quantity: 15,
			remaining_quantity: 15,
			unit: "portions",
			divisible: true,
			useByDay: -5,
			allergens: ["eggs", "mustard"],
			storage: "refrigerated",
			pickupDay: -6,
			pickupHours: [12, 14],
			status: "withdrawn",
			created_at: at(-7, 10),
		}),
		lot({
			id: 307,
			supplierId: 102,
			title: "Yaourts nature",
			description: null,
			category: "dairy",
			quantity: 24,
			remaining_quantity: 0,
			unit: "pieces",
			divisible: false,
			useByDay: 5,
			allergens: ["milk"],
			storage: "refrigerated",
			pickupDay: 2,
			pickupHours: [9, 11],
			status: "reserved",
			created_at: at(-1, 14),
		}),
		lot({
			id: 308,
			supplierId: 103,
			title: "Viennoiseries",
			description: "Croissants et pains au chocolat de la veille.",
			category: "bakery",
			quantity: 5,
			remaining_quantity: 5,
			unit: "kg",
			divisible: true,
			useByDay: 1,
			allergens: ["gluten", "eggs", "milk"],
			storage: "ambient",
			pickupDay: 1,
			pickupHours: [7, 9],
			status: "available",
			created_at: at(0, 7),
		}),
	];

	const reservation = (
		fields: Omit<StoredReservation, "collected_at" | "cancelled_at"> &
			Partial<Pick<StoredReservation, "collected_at" | "cancelled_at">>,
	): StoredReservation => ({
		collected_at: null,
		cancelled_at: null,
		...fields,
	});

	const reservations: StoredReservation[] = [
		reservation({
			id: 401,
			lotId: 301,
			associationId: 201,
			quantity: 12,
			pickup_at: at(1, 14),
			status: "booked",
			created_at: at(-1, 12),
		}),
		reservation({
			id: 402,
			lotId: 303,
			associationId: 202,
			quantity: 12,
			pickup_at: at(1, 16),
			status: "booked",
			created_at: at(-1, 17),
		}),
		reservation({
			id: 403,
			lotId: 307,
			associationId: 204,
			quantity: 24,
			pickup_at: at(2, 10),
			status: "booked",
			created_at: at(-1, 15),
		}),
		reservation({
			id: 404,
			lotId: 304,
			associationId: 201,
			quantity: 12,
			pickup_at: at(-3, 14),
			status: "collected",
			created_at: at(-4, 12),
			collected_at: at(-3, 14),
		}),
		reservation({
			id: 405,
			lotId: 304,
			associationId: 202,
			quantity: 8,
			pickup_at: at(-3, 13),
			status: "collected",
			created_at: at(-4, 13),
			collected_at: at(-3, 13),
		}),
		reservation({
			id: 406,
			lotId: 306,
			associationId: 203,
			quantity: 15,
			pickup_at: at(-6, 13),
			status: "cancelled",
			created_at: at(-7, 11),
			cancelled_at: at(-6, 9),
		}),
	];

	return { organizations, lots, reservations };
}

const page = <T>(data: T[]): Page<T> => ({
	data,
	meta: { page: 1, per_page: 100, total: data.length },
});

const notFound = (message: string) =>
	new ApiError(404, { code: "not_found", message });
const conflict = (message: string) =>
	new ApiError(409, { code: "conflict", message });

const latestFirst = (a: { created_at: string }, b: { created_at: string }) =>
	b.created_at.localeCompare(a.created_at);

export function createMockBackOffice(now = new Date()): BackOfficeApi {
	const store = seed(now);

	function findOrganization(id: number) {
		const organization = store.organizations.find((org) => org.id === id);
		if (!organization) throw notFound("Organisation introuvable.");
		return organization;
	}

	function findLot(id: number) {
		const found = store.lots.find((lot) => lot.id === id);
		if (!found) throw notFound("Lot introuvable.");
		return found;
	}

	function summary(id: number): OrganizationSummary {
		const { type, name, supplier_type, address, location, contact_phone } =
			findOrganization(id);
		return { id, type, name, supplier_type, address, location, contact_phone };
	}

	function withoutMembers({
		members: _members,
		...organization
	}: OrganizationDetail): Organization {
		return structuredClone(organization);
	}

	function toLot({ supplierId, ...stored }: StoredLot): BackOfficeLot {
		return structuredClone({ ...stored, supplier: summary(supplierId) });
	}

	function toReservation({
		lotId,
		associationId,
		...stored
	}: StoredReservation): BackOfficeReservation {
		const {
			description: _description,
			category: _category,
			quantity: _quantity,
			remaining_quantity: _remaining,
			allergens: _allergens,
			status: _status,
			created_at: _createdAt,
			...lot
		} = toLot(findLot(lotId));
		return structuredClone({
			...stored,
			lot,
			association: summary(associationId),
		});
	}

	function cancel(reservation: StoredReservation) {
		reservation.status = "cancelled";
		reservation.cancelled_at = new Date().toISOString();
	}

	return {
		async listOrganizations({ type, status, q } = {}) {
			// The contract ignores a search shorter than 2 characters.
			const query = q && q.trim().length >= 2 ? q : null;
			return page(
				store.organizations
					.filter((org) => !type || org.type === type)
					.filter((org) => !status || org.status === status)
					.filter(
						(org) =>
							!query ||
							matchesSearch(
								[
									org.name,
									org.legal_id,
									org.address.postal_code,
									org.address.city,
								],
								query,
							),
					)
					.sort((a, b) => a.name.localeCompare(b.name, "fr"))
					.map(withoutMembers),
			);
		},

		async getOrganization(id) {
			return structuredClone(findOrganization(id));
		},

		// Its members can no longer log in, its bookings are cancelled and its lots withdrawn.
		async suspendOrganization(id, reason) {
			const organization = findOrganization(id);
			if (organization.status === "suspended") {
				throw conflict("Cette organisation est déjà suspendue.");
			}
			organization.status = "suspended";
			organization.suspension_reason = reason;

			for (const lot of store.lots) {
				if (
					lot.supplierId === id &&
					(lot.status === "available" || lot.status === "reserved")
				) {
					lot.status = "withdrawn";
				}
			}
			for (const booking of store.reservations) {
				if (booking.status !== "booked") continue;
				const lot = findLot(booking.lotId);
				if (lot.supplierId === id) cancel(booking);
				if (booking.associationId === id) {
					cancel(booking);
					lot.remaining_quantity += booking.quantity;
					if (lot.status === "reserved") lot.status = "available";
				}
			}
			return withoutMembers(organization);
		},

		async reactivateOrganization(id) {
			const organization = findOrganization(id);
			if (organization.status === "active") {
				throw conflict("Cette organisation est déjà active.");
			}
			organization.status = "active";
			organization.suspension_reason = null;
			return withoutMembers(organization);
		},

		async listLots({ status } = {}) {
			return page(
				store.lots
					.filter((lot) => !status || lot.status === status)
					.sort(latestFirst)
					.map(toLot),
			);
		},

		// Its bookings still to come are cancelled.
		async withdrawLot(id, _reason) {
			const lot = findLot(id);
			if (lot.status === "collected" || lot.status === "withdrawn") {
				throw conflict("Ce lot est déjà collecté ou retiré.");
			}
			lot.status = "withdrawn";
			for (const booking of store.reservations) {
				if (booking.lotId === id && booking.status === "booked")
					cancel(booking);
			}
			return toLot(lot);
		},

		async listReservations({ status } = {}) {
			return page(
				store.reservations
					.filter((reservation) => !status || reservation.status === status)
					.sort(latestFirst)
					.map(toReservation),
			);
		},
	};
}
