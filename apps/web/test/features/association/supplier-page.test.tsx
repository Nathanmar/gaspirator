import { screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import type { SupplierProfile } from "@/features/association/association-api";
import { SupplierPage } from "@/features/association/supplier-page";
import type { Lot } from "@/features/lots/lots-api";

import { associationMe, canteen } from "../../fixtures/association";
import { availableLot } from "../../fixtures/lots";
import { renderWithRouter } from "../../utils/render-with-router";

const profile: SupplierProfile = { ...canteen, available_lots_count: 2 };

// Taken whole, by a single association.
const yoghurts: Lot = {
	...availableLot,
	id: 43,
	title: "Yaourts nature",
	category: "dairy",
	quantity: 24,
	remaining_quantity: 24,
	unit: "pieces",
	divisible: false,
	allergens: [],
};

function renderPage(lots: Lot[] = [availableLot, yoghurts]) {
	return renderWithRouter(
		<SupplierPage
			supplier={profile}
			lots={lots}
			from={associationMe.association.location}
		/>,
		{ path: "/association/suppliers/3" },
	);
}

describe("SupplierPage", () => {
	it("presents the supplier, its distance and how to get there", async () => {
		renderPage();

		expect(
			await screen.findByRole("heading", {
				level: 1,
				name: "Cantine du lycée Ampère",
			}),
		).toBeInTheDocument();
		const main = screen.getByRole("heading", { level: 1 }).parentElement;
		expect(main).toHaveTextContent("Cantine");
		expect(main).toHaveTextContent("31 rue de la Bourse, 69002 Lyon");
		expect(main).toHaveTextContent("656 m");
		expect(screen.getByRole("link", { name: /Itinéraire/ })).toHaveAttribute(
			"href",
			"https://www.google.com/maps/dir/?api=1&destination=45.7631,4.8357",
		);
		expect(
			screen.getByRole("link", { name: /04 78 00 00 00/ }),
		).toHaveAttribute("href", "tel:0478000000");
		expect(
			screen.getByRole("link", { name: /Fournisseurs autour de vous/ }),
		).toHaveAttribute("href", "/association");
	});

	it("details each available lot", async () => {
		renderPage();

		const list = await screen.findByRole("list", { name: "Lots disponibles" });
		const [parmentier, yoghurt] = within(list).getAllByRole("listitem");

		expect(
			within(parmentier).getByRole("heading", { name: "Hachis parmentier" }),
		).toBeInTheDocument();
		expect(parmentier).toHaveTextContent("18 portions disponibles sur 30");
		expect(parmentier).toHaveTextContent("Plat cuisiné");
		expect(parmentier).toHaveTextContent("Réfrigéré");
		expect(parmentier).toHaveTextContent(
			"Collecte mar. 3 nov., entre 14:00 et 16:00",
		);
		expect(parmentier).toHaveTextContent("À consommer jusqu'au mer. 4 nov.");
		expect(parmentier).toHaveTextContent("Allergènes : Lait, Gluten");
		expect(parmentier).not.toHaveTextContent("À prendre en entier");

		expect(yoghurt).toHaveTextContent("24 pièces disponibles");
		expect(yoghurt).not.toHaveTextContent("sur 24");
		expect(yoghurt).toHaveTextContent("À prendre en entier");
		expect(yoghurt).toHaveTextContent("Aucun allergène déclaré");
	});

	it("says when the supplier has no lot left", async () => {
		renderPage([]);

		expect(
			await screen.findByText(
				"Ce fournisseur n'a plus de lot disponible pour l'instant.",
			),
		).toBeInTheDocument();
	});
});
