import { screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { SupplierHome } from "@/features/supplier/supplier-home";
import type { SupplierHomeData } from "@/features/supplier/supplier-loader";

import { supplierMe } from "../../fixtures/association";
import { availableLot, expiredLot, reservedLot } from "../../fixtures/lots";
import { renderWithRouter } from "../../utils/render-with-router";

const home: SupplierHomeData = {
	firstname: "Marie",
	supplier: supplierMe.supplier,
	// API order: most recently published first.
	lots: [availableLot, reservedLot, expiredLot],
};

function renderHome(data: Partial<SupplierHomeData> = {}) {
	return renderWithRouter(<SupplierHome data={{ ...home, ...data }} />, {
		path: "/supplier",
	});
}

describe("SupplierHome", () => {
	it("titles the page with the lots, under the supplier and its city", async () => {
		renderHome();

		expect(
			await screen.findByRole("heading", { level: 1, name: "Mes lots" }),
		).toBeInTheDocument();
		expect(
			screen.getByText("Cantine du lycée Ampère · Lyon"),
		).toBeInTheDocument();
	});

	it("leads to the publish form", async () => {
		renderHome();

		expect(
			await screen.findByRole("link", { name: "Publier un lot" }),
		).toHaveAttribute("href", "/supplier/lots/new");
	});

	it("lists the lots in the API order, with their status", async () => {
		renderHome();

		const list = await screen.findByRole("list", { name: "Mes lots" });
		const [available, reserved, expired] =
			within(list).getAllByRole("listitem");

		expect(available).toHaveTextContent("Hachis parmentier");
		expect(available).toHaveTextContent("Disponible");
		expect(available).toHaveTextContent("30 portions · reste 18 portions");
		expect(available).toHaveTextContent(
			"Collecte mar. 3 nov., entre 14:00 et 16:00",
		);
		expect(available).toHaveTextContent("À consommer jusqu'au mer. 4 nov.");
		expect(available).toHaveTextContent("Réfrigéré");

		expect(reserved).toHaveTextContent("Yaourts nature");
		expect(reserved).toHaveTextContent("Réservé");
		expect(reserved).toHaveTextContent("24 pièces");
		expect(reserved).not.toHaveTextContent("reste");

		expect(expired).toHaveTextContent("Pain de campagne");
		expect(expired).toHaveTextContent("Expiré");
		expect(expired).toHaveTextContent("3,5 kg");
	});

	it("opens each lot, to see who booked it", async () => {
		renderHome();

		const list = await screen.findByRole("list", { name: "Mes lots" });
		const [available, reserved, expired] =
			within(list).getAllByRole("listitem");

		expect(
			within(available).getByRole("link", { name: "Voir les réservations" }),
		).toHaveAttribute("href", "/supplier/lots/41");
		expect(
			within(reserved).getByRole("link", { name: "Voir les réservations" }),
		).toHaveAttribute("href", "/supplier/lots/39");
		// Nothing of it was booked.
		expect(
			within(expired).getByRole("link", { name: "Voir le lot" }),
		).toHaveAttribute("href", "/supplier/lots/35");
	});

	it("invites to publish a first lot when there is none", async () => {
		renderHome({ lots: [] });

		expect(
			await screen.findByText("Aucun lot publié pour l'instant."),
		).toBeInTheDocument();
		expect(
			screen.getByRole("link", { name: "Publier votre premier lot" }),
		).toHaveAttribute("href", "/supplier/lots/new");
	});
});
