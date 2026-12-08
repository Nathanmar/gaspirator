import { beforeEach, describe, expect, it } from "vitest";

import { useAuthStore } from "@/features/auth/auth-store";
import { getMe, homePath } from "@/features/auth/me";

import { adminMe, associationMe, supplierMe } from "../../fixtures/association";
import { tokens } from "../../fixtures/auth";
import { jsonResponse, mockFetch, requestedPaths } from "../../utils/fetch";

beforeEach(() => {
	useAuthStore.setState({ tokens });
});

describe("getMe", () => {
	it("asks the API who is logged in", async () => {
		const fetchMock = mockFetch(jsonResponse(200, associationMe));

		await expect(getMe()).resolves.toEqual(associationMe);
		expect(requestedPaths(fetchMock)).toEqual(["/me"]);
		expect(fetchMock.mock.calls[0][1]?.method).toBe("GET");
	});
});

describe("homePath", () => {
	it("sends the manager of an association to the association space", () => {
		expect(homePath(associationMe)).toBe("/association");
	});

	it("sends the manager of a supplier to the supplier space", () => {
		expect(homePath(supplierMe)).toBe("/supplier");
	});

	it("sends an admin to the home page for now", () => {
		expect(homePath(adminMe)).toBe("/");
	});
});
