import { describe, expect, it } from "vitest";

import { createMockBackOffice } from "@/features/admin/back-office-mock";

import { ADMIN_NOW } from "../../fixtures/admin";

const names = (page: { data: { name: string }[] }) =>
	page.data.map((organization) => organization.name);

describe("createMockBackOffice: organizations", () => {
	it("lists every organization by name", async () => {
		const page = await createMockBackOffice(ADMIN_NOW).listOrganizations();

		expect(page.meta.total).toBe(9);
		expect(names(page)).toEqual(
			[...names(page)].sort((a, b) => a.localeCompare(b, "fr")),
		);
	});

	it("filters by type and by status", async () => {
		const office = createMockBackOffice(ADMIN_NOW);

		const associations = await office.listOrganizations({
			type: "association",
		});
		expect(associations.data).toHaveLength(4);
		expect(associations.data.every((org) => org.type === "association")).toBe(
			true,
		);

		expect(
			names(await office.listOrganizations({ status: "suspended" })),
		).toEqual(["Épicerie solidaire Charonne", "Restaurant d'entreprise Bercy"]);
	});

	it.each([
		["epicerie", "Épicerie solidaire Charonne"],
		["W751000022", "Entraide Ménilmontant"],
		["75019", "Restaurant scolaire Jean-Jaurès"],
	])("finds %s by name, legal ID or postal code", async (q, name) => {
		const page = await createMockBackOffice(ADMIN_NOW).listOrganizations({
			q,
		});

		expect(names(page)).toEqual([name]);
	});

	it("ignores a search shorter than 2 characters", async () => {
		const page = await createMockBackOffice(ADMIN_NOW).listOrganizations({
			q: "e",
		});

		expect(page.meta.total).toBe(9);
	});

	it("gives an organization with its members", async () => {
		const organization =
			await createMockBackOffice(ADMIN_NOW).getOrganization(101);

		expect(organization.name).toBe("Restaurant scolaire Jean-Jaurès");
		expect(organization.members.map((member) => member.role)).toEqual([
			"manager",
			"member",
		]);
	});

	it("answers 404 for an unknown organization", async () => {
		await expect(
			createMockBackOffice(ADMIN_NOW).getOrganization(999),
		).rejects.toMatchObject({ status: 404 });
	});

	it("suspends an organization: its lots are withdrawn and its bookings cancelled", async () => {
		const office = createMockBackOffice(ADMIN_NOW);

		const suspended = await office.suspendOrganization(
			101,
			"Lots mal étiquetés",
		);

		expect(suspended).toMatchObject({
			status: "suspended",
			suspension_reason: "Lots mal étiquetés",
		});
		const withdrawn = await office.listLots({ status: "withdrawn" });
		expect(withdrawn.data.map((lot) => lot.title)).toContain(
			"Hachis parmentier",
		);
		const cancelled = await office.listReservations({ status: "cancelled" });
		expect(cancelled.data.map((reservation) => reservation.id)).toContain(401);
		// A lot already collected stays as it is.
		const collected = await office.listLots({ status: "collected" });
		expect(collected.data.map((lot) => lot.title)).toContain("Lasagnes");
	});

	it("refuses to suspend an organization twice (409)", async () => {
		await expect(
			createMockBackOffice(ADMIN_NOW).suspendOrganization(105, "Encore"),
		).rejects.toMatchObject({ status: 409 });
	});

	it("reactivates a suspended organization, but not an active one (409)", async () => {
		const office = createMockBackOffice(ADMIN_NOW);

		await expect(office.reactivateOrganization(105)).resolves.toMatchObject({
			status: "active",
			suspension_reason: null,
		});
		await expect(office.reactivateOrganization(101)).rejects.toMatchObject({
			status: 409,
		});
	});

	it("keeps each instance apart", async () => {
		await createMockBackOffice(ADMIN_NOW).suspendOrganization(101, "Motif");

		const other = await createMockBackOffice(ADMIN_NOW).getOrganization(101);

		expect(other.status).toBe("active");
	});
});

describe("createMockBackOffice: lots and reservations", () => {
	it("filters the lots by status", async () => {
		const page = await createMockBackOffice(ADMIN_NOW).listLots({
			status: "available",
		});

		expect(page.data).toHaveLength(3);
		expect(page.data.every((lot) => lot.status === "available")).toBe(true);
	});

	it("withdraws a lot and cancels its bookings", async () => {
		const office = createMockBackOffice(ADMIN_NOW);

		await expect(
			office.withdrawLot(303, "Rappel produit"),
		).resolves.toMatchObject({ status: "withdrawn" });
		const cancelled = await office.listReservations({ status: "cancelled" });
		expect(cancelled.data.map((reservation) => reservation.id)).toContain(402);
	});

	it("refuses to withdraw a collected lot (409)", async () => {
		await expect(
			createMockBackOffice(ADMIN_NOW).withdrawLot(304, "Trop tard"),
		).rejects.toMatchObject({ status: 409 });
	});

	it("filters the reservations by status", async () => {
		const page = await createMockBackOffice(ADMIN_NOW).listReservations({
			status: "booked",
		});

		expect(page.data).toHaveLength(3);
		expect(
			page.data.every((reservation) => reservation.status === "booked"),
		).toBe(true);
	});
});
