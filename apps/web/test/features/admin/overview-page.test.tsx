import { screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { PlatformStats } from "@/features/admin/admin-loader";
import { OverviewPage } from "@/features/admin/overview-page";

import { ADMIN_NOW, pendingRequests } from "../../fixtures/admin";
import { renderWithRouter } from "../../utils/render-with-router";

const platform: PlatformStats = {
	activeOrganizations: 6,
	flaggedOrganizations: 3,
	availableLots: 4,
	upcomingReservations: 2,
};

beforeEach(() => {
	vi.useFakeTimers({ toFake: ["Date"] });
	vi.setSystemTime(ADMIN_NOW);
});

afterEach(() => {
	vi.useRealTimers();
});

function renderOverview(requests = pendingRequests) {
	return renderWithRouter(
		<OverviewPage
			firstname="Marie"
			requests={requests}
			total={requests.length}
			platform={platform}
		/>,
		{ path: "/admin" },
	);
}

/** Value shown next to a figure's label (`<dt>` then `<dd>`). */
function figure(section: HTMLElement, label: string) {
	return within(section).getByText(label).nextElementSibling?.textContent;
}

describe("OverviewPage", () => {
	it("greets the admin", async () => {
		renderOverview();

		expect(
			await screen.findByRole("heading", { level: 1, name: "Bonjour Marie" }),
		).toBeInTheDocument();
	});

	it("sums up the pending registration requests", async () => {
		renderOverview();

		const section = await screen.findByRole("region", {
			name: "Inscriptions",
		});
		expect(figure(section, "Demandes en attente")).toBe("3");
		expect(figure(section, "Fournisseurs")).toBe("2");
		expect(figure(section, "Associations")).toBe("1");
		expect(figure(section, "Plus ancienne")).toBe("il y a 2 jours");
	});

	it("lists the oldest requests first, each opening its detail", async () => {
		renderOverview();

		const list = await screen.findByRole("list", {
			name: "À traiter en priorité",
		});
		const links = within(list).getAllByRole("link");
		expect(links[0]).toHaveTextContent("Caisse des écoles du 11e");
		expect(links[0]).toHaveAttribute(
			"href",
			"/admin/registration-requests?request=31",
		);
		expect(links[2]).toHaveTextContent("Supermarché Bio Oberkampf");
	});

	it("says when every request has been handled", async () => {
		renderOverview([]);

		expect(
			await screen.findByText("Aucune demande en attente. Tout est à jour."),
		).toBeInTheDocument();
	});

	it("shows the platform activity, marked as mocked", async () => {
		renderOverview();

		const section = await screen.findByRole("region", {
			name: /Activité de la plateforme/,
		});
		expect(section).toHaveTextContent("MOCKED");
		expect(figure(section, "Organisations actives")).toBe("6");
		expect(figure(section, "À surveiller")).toBe("3");
		expect(figure(section, "Lots disponibles")).toBe("4");
		expect(figure(section, "Réservations à venir")).toBe("2");
	});
});
