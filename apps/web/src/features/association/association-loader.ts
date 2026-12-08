import { redirect } from "@tanstack/react-router";
import { z } from "zod";

import type { Association } from "@/features/auth/auth-api";
import { getMe } from "@/features/auth/me";
import { getLot, type Lot } from "@/features/lots/lots-api";
import { withSession } from "@/features/space/with-session";
import type { Page } from "@/lib/api-client";

import {
	getReservation,
	getSupplier,
	listMyReservations,
	listSupplierLots,
	type Reservation,
	type SupplierSearchResult,
	searchSuppliers,
} from "./association-api";

export const RADIUS_OPTIONS = [5, 10, 25, 50] as const;
export const DEFAULT_RADIUS_KM = 10;

export const associationSearchSchema = z.object({
	radius_km: z.literal(RADIUS_OPTIONS).optional().catch(undefined),
});

type AssociationAccount = {
	firstname: string;
	association: Association;
};

export type AssociationHomeData = AssociationAccount & {
	reservations: Reservation[];
	suppliers: Page<SupplierSearchResult>;
};

export function loadAssociationAccount(): Promise<AssociationAccount> {
	return withSession("association", async () => {
		const me = await getMe();
		if (!me.association) throw redirect({ to: "/" });
		return { firstname: me.firstname, association: me.association };
	});
}

export function loadAssociationHome(radius: number) {
	return withSession("association", async () => {
		const [reservations, suppliers] = await Promise.all([
			listMyReservations(),
			searchSuppliers({ radius_km: radius }),
		]);
		return { reservations: reservations.data, suppliers };
	});
}

export function loadReservationHistory(): Promise<Reservation[]> {
	return withSession(
		"association",
		async () => (await listMyReservations({ per_page: 100 })).data,
	);
}

export function loadReservation(id: number): Promise<Reservation> {
	return withSession("association", () => getReservation(id));
}

export function loadSupplierPage(id: number) {
	return withSession("association", async () => {
		const [supplier, lots] = await Promise.all([
			getSupplier(id),
			listSupplierLots(id),
		]);
		return { supplier, lots: lots.data };
	});
}

export function loadLotToReserve(id: number): Promise<Lot> {
	return withSession("association", () => getLot(id));
}
