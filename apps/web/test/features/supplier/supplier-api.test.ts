import { beforeEach, describe, expect, it } from "vitest";

import { useAuthStore } from "@/features/auth/auth-store";
import {
	confirmReservation,
	listLotReservations,
} from "@/features/supplier/supplier-api";

import { tokens } from "../../fixtures/auth";
import { lotReservations, restosBooking } from "../../fixtures/supplier";
import {
	jsonResponse,
	mockFetch,
	requestedPaths,
	sentBody,
} from "../../utils/fetch";

beforeEach(() => {
	useAuthStore.setState({ tokens });
});

describe("listLotReservations", () => {
	it("lists who booked the lot", async () => {
		const fetchMock = mockFetch(jsonResponse(200, { data: lotReservations }));

		await expect(listLotReservations(41)).resolves.toEqual({
			data: lotReservations,
		});
		expect(requestedPaths(fetchMock)).toEqual(["/lots/41/reservations"]);
	});
});

describe("confirmReservation", () => {
	it("sends the pickup code of the reservation", async () => {
		const collected = {
			...restosBooking,
			status: "collected",
			collected_at: "2026-11-03T14:16:00Z",
		};
		const fetchMock = mockFetch(jsonResponse(200, collected));

		await expect(
			confirmReservation(3, { pickup_code: "482913" }),
		).resolves.toEqual(collected);
		expect(requestedPaths(fetchMock)).toEqual(["/reservations/3/confirm"]);
		expect(fetchMock.mock.calls[0][1]?.method).toBe("POST");
		expect(sentBody(fetchMock)).toEqual({ pickup_code: "482913" });
	});
});
