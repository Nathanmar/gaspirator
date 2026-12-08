import type { RegistrationRequest } from "@/features/auth/auth-api";

// Admin tests run on 2 December 2026 at 10:00 in Paris (09:00 UTC).
export const ADMIN_NOW = new Date("2026-12-02T09:00:00Z");

// Pending requests of `GET /admin/registration-requests`, oldest first.

export const canteenRequest: RegistrationRequest = {
	id: 31,
	status: "pending",
	supplier: {
		name: "Caisse des écoles du 11e",
		legal_id: "26750031200017",
		supplier_type: "canteen",
		address: {
			street: "12 place Léon Blum",
			postal_code: "75011",
			city: "Paris",
		},
		contact_phone: "01 53 27 10 00",
	},
	association: null,
	account: {
		firstname: "Léa",
		lastname: "Martin",
		email: "lea.martin@example.org",
	},
	supplier_id: null,
	association_id: null,
	created_at: "2026-11-30T09:00:00Z",
	decided_at: null,
};

export const associationRequest: RegistrationRequest = {
	id: 32,
	status: "pending",
	supplier: null,
	association: {
		name: "Entraide Belleville",
		legal_id: "W751234567",
		address: {
			street: "20 rue de Belleville",
			postal_code: "75020",
			city: "Paris",
		},
		contact_phone: "01 43 00 00 02",
	},
	account: {
		firstname: "Karim",
		lastname: "Benali",
		email: "karim.benali@example.org",
	},
	supplier_id: null,
	association_id: null,
	created_at: "2026-12-01T16:00:00Z",
	decided_at: null,
};

export const supermarketRequest: RegistrationRequest = {
	id: 33,
	status: "pending",
	supplier: {
		name: "Supermarché Bio Oberkampf",
		legal_id: "12345678900011",
		supplier_type: "supermarket",
		address: {
			street: "98 rue Oberkampf",
			postal_code: "75011",
			city: "Paris",
		},
		contact_phone: "01 48 00 00 03",
	},
	association: null,
	account: {
		firstname: "Inès",
		lastname: "Moreau",
		email: "ines.moreau@example.org",
	},
	supplier_id: null,
	association_id: null,
	created_at: "2026-12-02T08:30:00Z",
	decided_at: null,
};

export const pendingRequests = [
	canteenRequest,
	associationRequest,
	supermarketRequest,
];
