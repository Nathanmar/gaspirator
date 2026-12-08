import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { toast } from "sonner";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { backOffice } from "@/features/admin/back-office";
import { createMockBackOffice } from "@/features/admin/back-office-mock";
import { OrganizationPage } from "@/features/admin/organization-page";
import { OrganizationsPage } from "@/features/admin/organizations-page";

import { ADMIN_NOW } from "../../fixtures/admin";
import { renderWithRouter } from "../../utils/render-with-router";

beforeEach(() => {
	vi.useFakeTimers({ toFake: ["Date"] });
	vi.setSystemTime(ADMIN_NOW);
});

afterEach(() => {
	vi.useRealTimers();
	vi.restoreAllMocks();
});

const office = () => createMockBackOffice(ADMIN_NOW);

describe("OrganizationsPage", () => {
	async function renderList(
		search: Parameters<typeof OrganizationsPage>[0]["search"] = {},
	) {
		const page = await office().listOrganizations(search);
		return renderWithRouter(
			<OrganizationsPage
				organizations={page.data}
				total={page.meta.total}
				search={search}
			/>,
			{ path: "/admin/organizations", search },
		);
	}

	it("warns that its data is mocked", async () => {
		await renderList();

		expect(await screen.findByText(/Données simulées/)).toBeInTheDocument();
		expect(screen.getAllByText("MOCKED").length).toBeGreaterThan(0);
	});

	it("lists the organizations with their status, each opening its page", async () => {
		await renderList();

		const row = (
			await screen.findByRole("link", {
				name: "Restaurant d'entreprise Bercy",
			})
		).closest("tr");
		expect(row).toHaveTextContent("Fournisseur");
		expect(row).toHaveTextContent("Suspendue");
		expect(
			screen.getByRole("link", { name: "Restaurant d'entreprise Bercy" }),
		).toHaveAttribute("href", "/admin/organizations/105");
	});

	it("filters by status while keeping the type", async () => {
		await renderList({ type: "association" });

		expect(
			await screen.findByRole("link", { name: "Suspendues" }),
		).toHaveAttribute(
			"href",
			"/admin/organizations?type=association&status=suspended",
		);
		expect(screen.getByRole("link", { name: "Associations" })).toHaveAttribute(
			"aria-current",
			"page",
		);
	});

	it("says so when no organization matches", async () => {
		await renderList({ q: "introuvable" });

		expect(
			await screen.findByText(
				"Aucune organisation ne correspond à ces filtres.",
			),
		).toBeInTheDocument();
	});
});

describe("OrganizationPage", () => {
	async function renderOrganization(id: number) {
		const organization = await office().getOrganization(id);
		renderWithRouter(<OrganizationPage organization={organization} />, {
			path: `/admin/organizations/${id}`,
		});
		return organization;
	}

	it("shows the organization and its members", async () => {
		await renderOrganization(101);

		expect(
			await screen.findByRole("heading", {
				level: 1,
				name: "Restaurant scolaire Jean-Jaurès",
			}),
		).toBeInTheDocument();
		const members = screen.getByRole("list", { name: "Membres" });
		const [manager] = within(members).getAllByRole("listitem");
		expect(manager).toHaveTextContent("Sophie Laurent");
		expect(manager).toHaveTextContent("Responsable");
	});

	it("suspends it with a reason", async () => {
		const success = vi.spyOn(toast, "success");
		const suspend = vi
			.spyOn(backOffice, "suspendOrganization")
			.mockImplementation((id, reason) =>
				office().suspendOrganization(id, reason),
			);
		await renderOrganization(101);

		await userEvent.click(
			await screen.findByRole("button", { name: "Suspendre" }),
		);
		const dialog = await screen.findByRole("alertdialog", {
			name: "Suspendre cette organisation ?",
		});
		await userEvent.click(
			within(dialog).getByRole("button", { name: "Oui, suspendre" }),
		);
		expect(
			await within(dialog).findByText(
				"Le motif doit contenir au moins 3 caractères.",
			),
		).toBeInTheDocument();
		expect(suspend).not.toHaveBeenCalled();

		await userEvent.type(
			within(dialog).getByLabelText("Motif"),
			"Lots mal étiquetés",
		);
		await userEvent.click(
			within(dialog).getByRole("button", { name: "Oui, suspendre" }),
		);

		await waitFor(() =>
			expect(suspend).toHaveBeenCalledWith(101, "Lots mal étiquetés"),
		);
		expect(success).toHaveBeenCalledWith(
			"Organisation suspendue : Restaurant scolaire Jean-Jaurès (MOCKED).",
		);
	});

	it("shows why a suspended organization was suspended, and reactivates it", async () => {
		const reactivate = vi
			.spyOn(backOffice, "reactivateOrganization")
			.mockImplementation((id) => office().reactivateOrganization(id));
		await renderOrganization(105);

		expect(
			await screen.findByText(
				"Lots publiés après leur date limite de consommation, à plusieurs reprises.",
			),
		).toBeInTheDocument();
		await userEvent.click(screen.getByRole("button", { name: "Réactiver" }));
		await userEvent.click(
			within(await screen.findByRole("alertdialog")).getByRole("button", {
				name: "Oui, réactiver",
			}),
		);

		await waitFor(() => expect(reactivate).toHaveBeenCalledWith(105));
	});
});
