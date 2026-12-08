import { beforeEach, describe, expect, it } from "vitest";

import {
	createReservation,
	getReservation,
	getSupplier,
	listMyReservations,
	listSupplierLots,
	searchSuppliers,
} from "@/features/association/association-api";
import { useAuthStore } from "@/features/auth/auth-store";

import {
	canteen,
	firstPage,
	nearbySupplier,
	soonReservation,
} from "../../fixtures/association";
import { tokens } from "../../fixtures/auth";
import { availableLot } from "../../fixtures/lots";
import {
	jsonResponse,
	mockFetch,
	requestedPaths,
	sentBody,
} from "../../utils/fetch";

beforeEach(() => {
	useAuthStore.setState({ tokens });
});

describe("searchSuppliers", () => {
	it("searches around the association within the given radius", async () => {
		const page = firstPage([nearbySupplier]);
		const fetchMock = mockFetch(jsonResponse(200, page));

		await expect(searchSuppliers({ radius_km: 25 })).resolves.toEqual(page);
		expect(requestedPaths(fetchMock)).toEqual(["/suppliers?radius_km=25"]);
		expect(
			new Headers(fetchMock.mock.calls[0][1]?.headers).get("Authorization"),
		).toBe("Bearer access");
	});
});

describe("listMyReservations", () => {
	it("lists the reservations of the association", async () => {
		const page = firstPage([soonReservation]);
		const fetchMock = mockFetch(jsonResponse(200, page));

		await expect(listMyReservations()).resolves.toEqual(page);
		expect(requestedPaths(fetchMock)).toEqual(["/me/reservations"]);
	});

	it("asks for a bigger page when needed", async () => {
		const fetchMock = mockFetch(jsonResponse(200, firstPage([])));

		await listMyReservations({ per_page: 100 });

		expect(requestedPaths(fetchMock)).toEqual([
			"/me/reservations?per_page=100",
		]);
	});
});

describe("getReservation", () => {
	it("gets one reservation of the association, with its pickup code", async () => {
		const fetchMock = mockFetch(jsonResponse(200, soonReservation));

		await expect(getReservation(3)).resolves.toEqual(soonReservation);
		expect(requestedPaths(fetchMock)).toEqual(["/reservations/3"]);
	});
});

describe("getSupplier", () => {
	it("gets the profile of a supplier, with its number of available lots", async () => {
		const profile = { ...canteen, available_lots_count: 1 };
		const fetchMock = mockFetch(jsonResponse(200, profile));

		await expect(getSupplier(3)).resolves.toEqual(profile);
		expect(requestedPaths(fetchMock)).toEqual(["/suppliers/3"]);
	});
});

describe("listSupplierLots", () => {
	it("lists the lots of a supplier that can still be booked", async () => {
		const fetchMock = mockFetch(jsonResponse(200, { data: [availableLot] }));

		await expect(listSupplierLots(3)).resolves.toEqual({
			data: [availableLot],
		});
		expect(requestedPaths(fetchMock)).toEqual(["/suppliers/3/lots"]);
	});
});

describe("createReservation", () => {
	it("books the lot for the association, at the chosen pickup time", async () => {
		const fetchMock = mockFetch(jsonResponse(201, soonReservation));
		const body = { quantity: 12, pickup_at: "2026-11-03T14:15:00.000Z" };

		await expect(createReservation(41, body)).resolves.toEqual(soonReservation);
		expect(requestedPaths(fetchMock)).toEqual(["/lots/41/reservations"]);
		expect(fetchMock.mock.calls[0][1]?.method).toBe("POST");
		expect(sentBody(fetchMock)).toEqual(body);
	});
});
