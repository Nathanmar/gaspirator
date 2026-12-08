import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { toast } from "sonner";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { RequestsSearch } from "@/features/admin/admin-loader";
import { RegistrationRequestsPage } from "@/features/admin/registration-requests-page";
import { useAuthStore } from "@/features/auth/auth-store";

import {
	ADMIN_NOW,
	canteenRequest,
	pendingRequests,
} from "../../fixtures/admin";
import { tokens } from "../../fixtures/auth";
import { jsonResponse, mockFetch, requestedPaths } from "../../utils/fetch";
import { renderWithRouter } from "../../utils/render-with-router";

beforeEach(() => {
	vi.useFakeTimers({ toFake: ["Date"] });
	vi.setSystemTime(ADMIN_NOW);
	useAuthStore.setState({ tokens });
});

afterEach(() => {
	vi.useRealTimers();
	vi.restoreAllMocks();
});

function renderPage(search: RequestsSearch = {}, requests = pendingRequests) {
	return renderWithRouter(
		<RegistrationRequestsPage
			requests={requests}
			total={requests.length}
			search={search}
		/>,
		{ path: "/admin/registration-requests", search },
	);
}

async function listedNames() {
	const list = await screen.findByRole("list", { name: "Demandes en attente" });
	return within(list)
		.getAllByRole("listitem")
		.map((item) => within(item).getByRole("link").textContent);
}

describe("RegistrationRequestsPage: list", () => {
	it("lists the pending requests, oldest first", async () => {
		renderPage();

		expect(await listedNames()).toEqual([
			expect.stringContaining("Caisse des écoles du 11e"),
			expect.stringContaining("Entraide Belleville"),
			expect.stringContaining("Supermarché Bio Oberkampf"),
		]);
		const [canteen] = within(
			screen.getByRole("list", { name: "Demandes en attente" }),
		).getAllByRole("listitem");
		expect(canteen).toHaveTextContent("Fournisseur");
		expect(canteen).toHaveTextContent("Paris");
		expect(canteen).toHaveTextContent("Léa Martin");
		expect(canteen).toHaveTextContent("il y a 2 jours");
	});

	it("counts the requests of each type in the filters", async () => {
		renderPage();

		expect(
			await screen.findByRole("link", { name: "Toutes 3" }),
		).toHaveAttribute("aria-current", "page");
		expect(
			screen.getByRole("link", { name: "Fournisseurs 2" }),
		).toHaveAttribute("href", "/admin/registration-requests?type=supplier");
		expect(
			screen.getByRole("link", { name: "Associations 1" }),
		).toHaveAttribute("href", "/admin/registration-requests?type=association");
	});

	it("shows one type only once filtered", async () => {
		renderPage({ type: "association" });

		expect(await listedNames()).toEqual([
			expect.stringContaining("Entraide Belleville"),
		]);
	});

	it.each([
		["lea.martin", "Caisse des écoles du 11e"],
		["w751234567", "Entraide Belleville"],
		["oberkampf", "Supermarché Bio Oberkampf"],
		["ecoles", "Caisse des écoles du 11e"],
	])("finds “%s” in the name, e-mail, legal ID or address", async (q, name) => {
		renderPage({ q });

		expect(await listedNames()).toEqual([expect.stringContaining(name)]);
	});

	it("updates the address as the admin types a search", async () => {
		const router = renderPage();

		await userEvent.type(await screen.findByLabelText("Rechercher"), "bio");

		await waitFor(() =>
			expect(router.state.location.search).toEqual({ q: "bio" }),
		);
	});

	it("shows the newest first on demand", async () => {
		renderPage({ sort: "newest" });

		expect(await listedNames()).toEqual([
			expect.stringContaining("Supermarché Bio Oberkampf"),
			expect.stringContaining("Entraide Belleville"),
			expect.stringContaining("Caisse des écoles du 11e"),
		]);
	});

	it("says so when no request matches", async () => {
		renderPage({ q: "introuvable" });

		expect(
			await screen.findByText(
				"Aucune demande ne correspond à votre recherche.",
			),
		).toBeInTheDocument();
	});

	it("says there is nothing to do when no request is pending", async () => {
		renderPage({}, []);

		expect(
			await screen.findByText("Aucune demande en attente."),
		).toBeInTheDocument();
	});
});

describe("RegistrationRequestsPage: detail", () => {
	it("asks to pick a request when none is selected", async () => {
		renderPage();

		expect(
			await screen.findByText("Sélectionnez une demande pour voir le détail."),
		).toBeInTheDocument();
	});

	it("shows the selected request with what the admin needs to check it", async () => {
		renderPage({ request: 31 });

		const detail = await screen.findByRole("region", {
			name: "Caisse des écoles du 11e",
		});
		expect(detail).toHaveTextContent("Fournisseur · Cantine");
		expect(detail).toHaveTextContent("267 500 312 00017");
		expect(detail).toHaveTextContent("12 place Léon Blum, 75011 Paris");
		expect(detail).toHaveTextContent("Léa Martin");
		expect(
			within(detail).getByRole("link", {
				name: /Vérifier sur l'Annuaire des entreprises/,
			}),
		).toHaveAttribute(
			"href",
			"https://annuaire-entreprises.data.gouv.fr/etablissement/26750031200017",
		);
		expect(
			within(detail).getByRole("link", { name: /Voir sur la carte/ }),
		).toHaveAttribute(
			"href",
			"https://www.openstreetmap.org/search?query=12%20place%20L%C3%A9on%20Blum%2C%2075011%20Paris",
		);
		expect(
			within(detail).getByRole("link", { name: "lea.martin@example.org" }),
		).toHaveAttribute("href", "mailto:lea.martin@example.org");
		expect(
			within(detail).getByRole("link", { name: /01 53 27 10 00/ }),
		).toHaveAttribute("href", "tel:0153271000");
	});

	it("looks an association up by its RNA number", async () => {
		renderPage({ request: 32 });

		const detail = await screen.findByRole("region", {
			name: "Entraide Belleville",
		});
		expect(
			within(detail).getByRole("link", {
				name: /Vérifier sur l'Annuaire des entreprises/,
			}),
		).toHaveAttribute(
			"href",
			"https://annuaire-entreprises.data.gouv.fr/rechercher?terme=W751234567",
		);
	});
});

describe("RegistrationRequestsPage: decisions", () => {
	it("approves after confirmation, then opens the next request", async () => {
		const success = vi.spyOn(toast, "success");
		const fetchMock = mockFetch(
			jsonResponse(200, {
				...canteenRequest,
				status: "approved",
				supplier_id: 50,
			}),
		);
		const router = renderPage({ request: 31 });

		await userEvent.click(
			await screen.findByRole("button", { name: "Accepter" }),
		);
		const dialog = await screen.findByRole("alertdialog", {
			name: "Accepter cette demande ?",
		});
		expect(dialog).toHaveTextContent("lea.martin@example.org");
		await userEvent.click(
			within(dialog).getByRole("button", { name: "Oui, accepter" }),
		);

		await waitFor(() =>
			expect(router.state.location.search).toEqual({ request: 32 }),
		);
		expect(requestedPaths(fetchMock)).toEqual([
			"/admin/registration-requests/31/approve",
		]);
		expect(success).toHaveBeenCalledWith(
			"Demande acceptée\u00a0: Caisse des écoles du 11e. Un e-mail a été envoyé à lea.martin@example.org.",
		);
	});

	it("rejects after confirmation", async () => {
		const success = vi.spyOn(toast, "success");
		const fetchMock = mockFetch(
			jsonResponse(200, { ...canteenRequest, status: "rejected" }),
		);
		renderPage({ request: 31 });

		await userEvent.click(
			await screen.findByRole("button", { name: "Refuser" }),
		);
		const dialog = await screen.findByRole("alertdialog", {
			name: "Refuser cette demande ?",
		});
		await userEvent.click(
			within(dialog).getByRole("button", { name: "Oui, refuser" }),
		);

		await waitFor(() =>
			expect(success).toHaveBeenCalledWith(
				"Demande refusée\u00a0: Caisse des écoles du 11e. Un e-mail a été envoyé à lea.martin@example.org.",
			),
		);
		expect(requestedPaths(fetchMock)).toEqual([
			"/admin/registration-requests/31/reject",
		]);
	});

	it("sends nothing when the admin cancels", async () => {
		const fetchMock = mockFetch(jsonResponse(200, canteenRequest));
		renderPage({ request: 31 });

		await userEvent.click(
			await screen.findByRole("button", { name: "Refuser" }),
		);
		await userEvent.click(
			within(await screen.findByRole("alertdialog")).getByRole("button", {
				name: "Annuler",
			}),
		);

		await waitFor(() =>
			expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument(),
		);
		expect(fetchMock).not.toHaveBeenCalled();
	});

	it("says so when another admin already handled the request (409)", async () => {
		const info = vi.spyOn(toast, "info");
		mockFetch(
			jsonResponse(409, {
				code: "conflict",
				message: "Cette demande a déjà été traitée.",
			}),
		);
		renderPage({ request: 31 });

		await userEvent.click(
			await screen.findByRole("button", { name: "Accepter" }),
		);
		await userEvent.click(
			within(await screen.findByRole("alertdialog")).getByRole("button", {
				name: "Oui, accepter",
			}),
		);

		await waitFor(() =>
			expect(info).toHaveBeenCalledWith("Cette demande a déjà été traitée."),
		);
		expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
	});

	it("keeps the dialog open with the error when the server cannot be reached", async () => {
		globalThis.fetch = vi.fn<typeof fetch>().mockRejectedValue(new TypeError());
		renderPage({ request: 31 });

		await userEvent.click(
			await screen.findByRole("button", { name: "Accepter" }),
		);
		const dialog = await screen.findByRole("alertdialog");
		await userEvent.click(
			within(dialog).getByRole("button", { name: "Oui, accepter" }),
		);

		expect(await within(dialog).findByRole("alert")).toHaveTextContent(
			"Impossible de joindre le serveur. Vérifiez votre connexion.",
		);
	});
});
