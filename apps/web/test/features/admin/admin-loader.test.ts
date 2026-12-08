import { isRedirect } from "@tanstack/react-router";
import { toast } from "sonner";
import { beforeEach, describe, expect, it, vi } from "vitest";

import {
	loadAdminAccount,
	loadPendingRequests,
	requestsSearchSchema,
} from "@/features/admin/admin-loader";
import { useAuthStore } from "@/features/auth/auth-store";

import { pendingRequests } from "../../fixtures/admin";
import { adminMe, associationMe, firstPage } from "../../fixtures/association";
import { tokens } from "../../fixtures/auth";
import { jsonResponse, mockApi, requestedPaths } from "../../utils/fetch";

const expired = jsonResponse(401, {
	code: "unauthorized",
	message: "Token invalide ou expiré.",
});

beforeEach(() => {
	useAuthStore.setState({ tokens });
});

describe("loadAdminAccount", () => {
	it("loads the admin's name and e-mail", async () => {
		mockApi({ "/me": jsonResponse(200, adminMe) });

		await expect(loadAdminAccount()).resolves.toEqual({
			firstname: "Marie",
			lastname: "Dupont",
			email: "marie.dupont@example.org",
		});
	});

	it("sends any other account to the home page", async () => {
		mockApi({ "/me": jsonResponse(200, associationMe) });

		const thrown = await loadAdminAccount().catch((error) => error);

		expect(isRedirect(thrown)).toBe(true);
		expect(thrown).toMatchObject({ options: { to: "/" } });
	});

	it("sends back to the login page, without a space, once the session has expired", async () => {
		const info = vi.spyOn(toast, "info");
		mockApi({ "/me": expired, "/auth/refresh": expired });

		const thrown = await loadAdminAccount().catch((error) => error);

		expect(isRedirect(thrown)).toBe(true);
		expect(thrown).toMatchObject({ options: { to: "/login" } });
		expect(thrown.options.search).toEqual({});
		expect(info).toHaveBeenCalledWith(
			"Votre session a expiré. Reconnectez-vous.",
			expect.anything(),
		);
	});
});

describe("loadPendingRequests", () => {
	it("loads the pending registration requests", async () => {
		const page = firstPage(pendingRequests);
		const fetchMock = mockApi({
			"/admin/registration-requests": jsonResponse(200, page),
		});

		await expect(loadPendingRequests()).resolves.toEqual(page);
		expect(requestedPaths(fetchMock)).toEqual([
			"/admin/registration-requests?per_page=100",
		]);
	});
});

describe("requestsSearchSchema", () => {
	it("keeps the filters, the order and the selected request", () => {
		expect(
			requestsSearchSchema.parse({
				type: "supplier",
				q: "cantine",
				sort: "newest",
				request: 31,
			}),
		).toEqual({ type: "supplier", q: "cantine", sort: "newest", request: 31 });
	});

	it("drops values it does not know", () => {
		expect(
			requestsSearchSchema.parse({
				type: "admin",
				sort: "random",
				request: "x",
			}),
		).toEqual({});
	});
});
