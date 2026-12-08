import { screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { createReserveMap } from "@/components/landing/map/create-reserve-map";
import type { SupplierProfile } from "@/features/association/association-api";
import { SupplierPage } from "@/features/association/supplier-page";
import type { Lot } from "@/features/lots/lots-api";

import { associationMe, canteen } from "../../fixtures/association";
import { availableLot, NOW } from "../../fixtures/lots";
import { renderWithRouter } from "../../utils/render-with-router";

// MapLibre needs WebGL, which jsdom lacks: check what the map is given instead.
const handle = {
	remove: vi.fn(),
	select: vi.fn(),
	zoomIn: vi.fn(),
	zoomOut: vi.fn(),
};
const createMap = vi.fn<typeof createReserveMap>(() => handle);
vi.mock("@/components/landing/map/create-reserve-map", () => ({
	createReserveMap: (...args: Parameters<typeof createReserveMap>) =>
		createMap(...args),
}));

beforeEach(() => {
	vi.useFakeTimers({ toFake: ["Date"] });
	// Monday 2 November 2026, 10:00 in Lyon.
	vi.setSystemTime(NOW);
	createMap.mockClear();
});

afterEach(() => {
	vi.useRealTimers();
});

const profile: SupplierProfile = { ...canteen, available_lots_count: 3 };

// Collected on Thursday, taken whole, by a single association.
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
	use_by_date: "2026-11-09",
	pickup_start: "2026-11-05T08:00:00Z",
	pickup_end: "2026-11-05T10:00:00Z",
};

// Its pickup window is open right now, and it must be eaten today.
const bread: Lot = {
	...availableLot,
	id: 44,
	title: "Pain de campagne",
	category: "bakery",
	quantity: 4,
	remaining_quantity: 4,
	unit: "kg",
	allergens: ["gluten"],
	use_by_date: "2026-11-02",
	pickup_start: "2026-11-02T08:00:00Z",
	pickup_end: "2026-11-02T11:00:00Z",
};

function renderPage(lots: Lot[] = [yoghurts, availableLot, bread]) {
	return renderWithRouter(
		<SupplierPage
			supplier={profile}
			lots={lots}
			from={associationMe.association.location}
		/>,
		{ path: "/association/suppliers/3" },
	);
}

/** Value shown next to a figure's label (`<dt>` then `<dd>`). */
function figure(label: string) {
	return screen.getByText(label).nextElementSibling?.textContent;
}

describe("SupplierPage", () => {
	it("presents the supplier and how to reach it", async () => {
		renderPage();

		expect(
			await screen.findByRole("heading", {
				level: 1,
				name: "Cantine du lycée Ampère",
			}),
		).toBeInTheDocument();
		expect(screen.getByText("Cantine")).toBeInTheDocument();
		expect(
			screen.getByText("31 rue de la Bourse, 69002 Lyon"),
		).toBeInTheDocument();
		expect(
			screen.getByRole("link", { name: /04 78 00 00 00/ }),
		).toHaveAttribute("href", "tel:0478000000");
		expect(
			screen.getByRole("link", { name: /Fournisseurs autour de vous/ }),
		).toHaveAttribute("href", "/association");
	});

	it("maps the association and the supplier, with the distance and the way there", async () => {
		renderPage();

		const map = await screen.findByRole("group", { name: "Plan d'accès" });
		expect(map).toHaveTextContent("656 m");
		expect(
			within(map).getByRole("link", { name: /Itinéraire/ }),
		).toHaveAttribute(
			"href",
			"https://www.google.com/maps/dir/?api=1&destination=45.7631,4.8357",
		);

		await waitFor(() => expect(createMap).toHaveBeenCalled());
		const options = createMap.mock.calls[0][1];
		const { latitude, longitude } = associationMe.association.location;
		expect(options.origin).toEqual([longitude, latitude]);
		expect(options.pins).toEqual([
			expect.objectContaining({
				id: 3,
				label: "Cantine du lycée Ampère",
				lngLat: [4.8357, 45.7631],
			}),
		]);
		expect(options.selectedId).toBe(3);
	});

	it("sums up what can be collected and how soon", async () => {
		renderPage();

		await screen.findByRole("heading", { level: 1 });
		expect(figure("Lots")).toBe("3");
		// The bread's window is open, until 12:00.
		expect(figure("Prochaine collecte")).toBe("en ce moment, jusqu'à 12:00");
		expect(figure("DLC la plus proche")).toBe("aujourd'hui");
	});

	it("lists the lots by pickup time, the soonest first, with how soon it is", async () => {
		renderPage();

		const list = await screen.findByRole("list", { name: "Lots disponibles" });
		// Direct children only: each lot holds its own list of allergens.
		const [now, tomorrow, later] = [...list.children] as HTMLElement[];
		expect(within(now).getByRole("heading")).toHaveTextContent(
			"Pain de campagne",
		);
		expect(now).toHaveTextContent("En ce moment");
		expect(now).toHaveTextContent("À consommer aujourd'hui");

		expect(within(tomorrow).getByRole("heading")).toHaveTextContent(
			"Hachis parmentier",
		);
		expect(tomorrow).toHaveTextContent("Demain");
		expect(later).not.toHaveTextContent(/Demain|Aujourd'hui|En ce moment/);
	});

	it("details a lot partly booked", async () => {
		renderPage([availableLot]);

		const list = await screen.findByRole("list", { name: "Lots disponibles" });
		const lot = list.firstElementChild as HTMLElement;
		expect(lot).toHaveTextContent("18 portions disponibles");
		expect(lot).toHaveTextContent("sur 30");
		expect(lot).toHaveTextContent("Plat cuisiné");
		expect(lot).toHaveTextContent("Réfrigéré");
		expect(lot).toHaveTextContent("Divisible");
		expect(lot).toHaveTextContent("Collecte mar. 3 nov., entre 14:00 et 16:00");
		expect(lot).toHaveTextContent("À consommer jusqu'au mer. 4 nov.");
		const allergens = within(lot).getByRole("list", { name: "Allergènes" });
		expect(
			within(allergens)
				.getAllByRole("listitem")
				.map((item) => item.textContent),
		).toEqual(["Lait", "Gluten"]);
	});

	it("leads to the booking of each lot", async () => {
		renderPage([availableLot]);

		const list = await screen.findByRole("list", { name: "Lots disponibles" });
		expect(
			within(list.firstElementChild as HTMLElement).getByRole("link", {
				name: /Réserver/,
			}),
		).toHaveAttribute("href", "/association/lots/41");
	});

	it("tells a lot is taken whole, and when it declares no allergen", async () => {
		renderPage([yoghurts]);

		const list = await screen.findByRole("list", { name: "Lots disponibles" });
		expect(list).toHaveTextContent("24 pièces disponibles");
		expect(list).not.toHaveTextContent("sur 24");
		expect(list).toHaveTextContent("À prendre en entier");
		expect(list).toHaveTextContent("Aucun allergène déclaré");
	});

	it("says when the supplier has no lot left", async () => {
		renderPage([]);

		expect(
			await screen.findByText(
				"Ce fournisseur n'a plus de lot disponible pour l'instant.",
			),
		).toBeInTheDocument();
		expect(screen.queryByText("Prochaine collecte")).not.toBeInTheDocument();
	});
});
