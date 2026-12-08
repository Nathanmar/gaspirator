import { beforeEach, describe, expect, it } from "vitest";

import {
	approveRegistrationRequest,
	listPendingRegistrationRequests,
	rejectRegistrationRequest,
} from "@/features/admin/admin-api";
import { useAuthStore } from "@/features/auth/auth-store";

import { canteenRequest, pendingRequests } from "../../fixtures/admin";
import { firstPage } from "../../fixtures/association";
import { tokens } from "../../fixtures/auth";
import { jsonResponse, mockFetch, requestedPaths } from "../../utils/fetch";

beforeEach(() => {
	useAuthStore.setState({ tokens });
});

describe("listPendingRegistrationRequests", () => {
	it("asks for as many pending requests as a page holds", async () => {
		const page = firstPage(pendingRequests);
		const fetchMock = mockFetch(jsonResponse(200, page));

		await expect(listPendingRegistrationRequests()).resolves.toEqual(page);
		expect(requestedPaths(fetchMock)).toEqual([
			"/admin/registration-requests?per_page=100",
		]);
		expect(
			new Headers(fetchMock.mock.calls[0][1]?.headers).get("Authorization"),
		).toBe("Bearer access");
	});
});

describe("approveRegistrationRequest", () => {
	it("approves the request, without a body", async () => {
		const approved = { ...canteenRequest, status: "approved", supplier_id: 50 };
		const fetchMock = mockFetch(jsonResponse(200, approved));

		await expect(approveRegistrationRequest(31)).resolves.toEqual(approved);
		expect(requestedPaths(fetchMock)).toEqual([
			"/admin/registration-requests/31/approve",
		]);
		expect(fetchMock.mock.calls[0][1]?.method).toBe("POST");
		expect(fetchMock.mock.calls[0][1]?.body).toBeUndefined();
	});
});

describe("rejectRegistrationRequest", () => {
	it("rejects the request, without a body", async () => {
		const rejected = { ...canteenRequest, status: "rejected" };
		const fetchMock = mockFetch(jsonResponse(200, rejected));

		await expect(rejectRegistrationRequest(31)).resolves.toEqual(rejected);
		expect(requestedPaths(fetchMock)).toEqual([
			"/admin/registration-requests/31/reject",
		]);
		expect(fetchMock.mock.calls[0][1]?.method).toBe("POST");
	});
});
