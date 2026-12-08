import { beforeEach, describe, expect, it } from "vitest";

import { useAuthStore } from "@/features/auth/auth-store";
import { createLot, getLot, listMyLots } from "@/features/lots/lots-api";

import { firstPage } from "../../fixtures/association";
import { tokens } from "../../fixtures/auth";
import { availableLot, lotCreate } from "../../fixtures/lots";
import {
	jsonResponse,
	mockFetch,
	requestedPaths,
	sentBody,
} from "../../utils/fetch";

beforeEach(() => {
	useAuthStore.setState({ tokens });
});

describe("createLot", () => {
	it("publishes the lot for the logged-in supplier", async () => {
		const fetchMock = mockFetch(jsonResponse(201, availableLot));

		await expect(createLot(lotCreate)).resolves.toEqual(availableLot);
		expect(requestedPaths(fetchMock)).toEqual(["/lots"]);
		expect(fetchMock.mock.calls[0][1]?.method).toBe("POST");
		expect(
			new Headers(fetchMock.mock.calls[0][1]?.headers).get("Authorization"),
		).toBe("Bearer access");
		expect(sentBody(fetchMock)).toEqual(lotCreate);
	});
});

describe("listMyLots", () => {
	it("lists the lots of the supplier", async () => {
		const page = firstPage([availableLot]);
		const fetchMock = mockFetch(jsonResponse(200, page));

		await expect(listMyLots()).resolves.toEqual(page);
		expect(requestedPaths(fetchMock)).toEqual(["/me/lots"]);
	});

	it("asks for a bigger page when told to", async () => {
		const fetchMock = mockFetch(jsonResponse(200, firstPage([])));

		await listMyLots({ per_page: 100 });

		expect(requestedPaths(fetchMock)).toEqual(["/me/lots?per_page=100"]);
	});
});

describe("getLot", () => {
	it("gets one lot, with what is left of it", async () => {
		const fetchMock = mockFetch(jsonResponse(200, availableLot));

		await expect(getLot(41)).resolves.toEqual(availableLot);
		expect(requestedPaths(fetchMock)).toEqual(["/lots/41"]);
	});
});
