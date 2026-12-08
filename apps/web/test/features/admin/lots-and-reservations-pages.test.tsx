import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { toast } from "sonner";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { backOffice } from "@/features/admin/back-office";
import { createMockBackOffice } from "@/features/admin/back-office-mock";
import { LotsPage } from "@/features/admin/lots-page";
import { ReservationsPage } from "@/features/admin/reservations-page";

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

describe("LotsPage", () => {
	async function renderLots(
		search: Parameters<typeof LotsPage>[0]["search"] = {},
	) {
		const page = await office().listLots(search);
		return renderWithRouter(
			<LotsPage lots={page.data} total={page.meta.total} search={search} />,
			{ path: "/admin/lots", search },
		);
	}

	it("lists every lot with its supplier and status, marked as mocked", async () => {
		await renderLots();

		expect(await screen.findByText(/Données simulées/)).toBeInTheDocument();
		const row = screen.getByText("Hachis parmentier").closest("tr");
		expect(row).toHaveTextContent("Restaurant scolaire Jean-Jaurès");
		expect(row).toHaveTextContent("Disponible");
		expect(row).toHaveTextContent("30 portions · reste 18 portions");
	});

	it("filters by status", async () => {
		await renderLots();

		expect(
			await screen.findByRole("link", { name: "Retirés" }),
		).toHaveAttribute("href", "/admin/lots?status=withdrawn");
	});

	it("withdraws a lot with a reason, but not a lot already collected", async () => {
		const success = vi.spyOn(toast, "success");
		const withdraw = vi
			.spyOn(backOffice, "withdrawLot")
			.mockImplementation((id, reason) => office().withdrawLot(id, reason));
		await renderLots();

		expect(
			screen.queryByRole("button", { name: "Retirer le lot Lasagnes" }),
		).not.toBeInTheDocument();
		await userEvent.click(
			await screen.findByRole("button", {
				name: "Retirer le lot Fruits et légumes de saison",
			}),
		);
		const dialog = await screen.findByRole("alertdialog", {
			name: "Retirer ce lot ?",
		});
		await userEvent.type(
			within(dialog).getByLabelText("Motif"),
			"Rappel produit",
		);
		await userEvent.click(
			within(dialog).getByRole("button", { name: "Oui, retirer" }),
		);

		await waitFor(() =>
			expect(withdraw).toHaveBeenCalledWith(303, "Rappel produit"),
		);
		expect(success).toHaveBeenCalledWith(
			"Lot retiré : Fruits et légumes de saison (MOCKED).",
		);
	});
});

describe("ReservationsPage", () => {
	async function renderReservations(
		search: Parameters<typeof ReservationsPage>[0]["search"] = {},
	) {
		const page = await office().listReservations(search);
		return renderWithRouter(
			<ReservationsPage
				reservations={page.data}
				total={page.meta.total}
				search={search}
			/>,
			{ path: "/admin/reservations", search },
		);
	}

	it("lists every reservation with the lot, the association and the supplier", async () => {
		await renderReservations();

		expect(await screen.findByText(/Données simulées/)).toBeInTheDocument();
		const row = screen.getAllByText("Hachis parmentier")[0].closest("tr");
		expect(row).toHaveTextContent("Les Restos solidaires du 11e");
		expect(row).toHaveTextContent("Restaurant scolaire Jean-Jaurès");
		expect(row).toHaveTextContent("12 portions");
		expect(row).toHaveTextContent("À venir");
	});

	it("filters by status", async () => {
		await renderReservations({ status: "cancelled" });

		expect(
			await screen.findByRole("link", { name: "Annulées" }),
		).toHaveAttribute("aria-current", "page");
		expect(screen.getAllByText("Annulée").length).toBeGreaterThan(0);
	});
});
