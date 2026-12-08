import { isRedirect } from "@tanstack/react-router";
import { toast } from "sonner";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useAuthStore } from "@/features/auth/auth-store";
import {
	loadSupplierAccount,
	loadSupplierLot,
	loadSupplierLots,
} from "@/features/supplier/supplier-loader";

import {
	associationMe,
	firstPage,
	supplierMe,
} from "../../fixtures/association";
import { tokens } from "../../fixtures/auth";
import { availableLot, reservedLot } from "../../fixtures/lots";
import { lotReservations } from "../../fixtures/supplier";
import { jsonResponse, mockApi, requestedPaths } from "../../utils/fetch";

const expired = jsonResponse(401, {
	code: "unauthorized",
	message: "Token invalide ou expiré.",
});

beforeEach(() => {
	useAuthStore.setState({ tokens });
});

describe("loadSupplierAccount", () => {
	it("loads the manager and the supplier", async () => {
		mockApi({ "/me": jsonResponse(200, supplierMe) });

		await expect(loadSupplierAccount()).resolves.toEqual({
			firstname: "Marie",
			supplier: supplierMe.supplier,
		});
	});

	it("sends an account that runs no supplier to the home page", async () => {
		mockApi({ "/me": jsonResponse(200, associationMe) });

		const thrown = await loadSupplierAccount().catch((error) => error);

		expect(isRedirect(thrown)).toBe(true);
		expect(thrown).toMatchObject({ options: { to: "/" } });
	});

	it("sends back to the supplier login once the session has expired", async () => {
		const info = vi.spyOn(toast, "info");
		mockApi({ "/me": expired, "/auth/refresh": expired });

		const thrown = await loadSupplierAccount().catch((error) => error);

		expect(isRedirect(thrown)).toBe(true);
		expect(thrown).toMatchObject({
			options: { to: "/login", search: { role: "supplier" } },
		});
		expect(info).toHaveBeenCalledWith(
			"Votre session a expiré. Reconnectez-vous.",
			expect.anything(),
		);
	});
});

describe("loadSupplierLots", () => {
	it("loads the lots of the supplier, as many as a page holds", async () => {
		const fetchMock = mockApi({
			"/me/lots": jsonResponse(200, firstPage([availableLot, reservedLot])),
		});

		await expect(loadSupplierLots()).resolves.toEqual([
			availableLot,
			reservedLot,
		]);
		expect(requestedPaths(fetchMock)).toEqual(["/me/lots?per_page=100"]);
	});
});

describe("loadSupplierLot", () => {
	it("loads the lot and who booked it, side by side", async () => {
		const fetchMock = mockApi({
			"/lots/41": jsonResponse(200, availableLot),
			"/lots/41/reservations": jsonResponse(200, { data: lotReservations }),
		});

		await expect(loadSupplierLot(41)).resolves.toEqual({
			lot: availableLot,
			reservations: lotReservations,
		});
		expect(requestedPaths(fetchMock).sort()).toEqual([
			"/lots/41",
			"/lots/41/reservations",
		]);
	});
});
