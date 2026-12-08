import { redirect } from "@tanstack/react-router";

import type { Reservation } from "@/features/association/association-api";
import type { Supplier } from "@/features/auth/auth-api";
import { getMe } from "@/features/auth/me";
import { getLot, type Lot, listMyLots } from "@/features/lots/lots-api";
import { withSession } from "@/features/space/with-session";

import { listLotReservations } from "./supplier-api";

type SupplierAccount = {
	firstname: string;
	supplier: Supplier;
};

export type SupplierHomeData = SupplierAccount & { lots: Lot[] };

export function loadSupplierAccount(): Promise<SupplierAccount> {
	return withSession("supplier", async () => {
		const me = await getMe();
		if (!me.supplier) throw redirect({ to: "/" });
		return { firstname: me.firstname, supplier: me.supplier };
	});
}

export function loadSupplierLots(): Promise<Lot[]> {
	return withSession(
		"supplier",
		async () => (await listMyLots({ per_page: 100 })).data,
	);
}

export function loadSupplierLot(
	id: number,
): Promise<{ lot: Lot; reservations: Reservation[] }> {
	return withSession("supplier", async () => {
		const [lot, reservations] = await Promise.all([
			getLot(id),
			listLotReservations(id),
		]);
		return { lot, reservations: reservations.data };
	});
}
