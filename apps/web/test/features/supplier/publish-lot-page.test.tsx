import { fireEvent, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { toast } from "sonner";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useAuthStore } from "@/features/auth/auth-store";
import { PublishLotPage } from "@/features/supplier/publish-lot-page";

import { tokens } from "../../fixtures/auth";
import { availableLot, lotCreate, NOW } from "../../fixtures/lots";
import { jsonResponse, mockFetch, sentBody } from "../../utils/fetch";
import { renderWithRouter } from "../../utils/render-with-router";

beforeEach(() => {
	vi.useFakeTimers({ toFake: ["Date"] });
	vi.setSystemTime(NOW);
	useAuthStore.setState({ tokens });
});

afterEach(() => {
	vi.useRealTimers();
});

function renderPage() {
	return renderWithRouter(<PublishLotPage />, { path: "/supplier/lots/new" });
}

// Native date pickers cannot be typed into key by key: their value is set at once.
function setDate(label: string, value: string) {
	fireEvent.change(screen.getByLabelText(label), { target: { value } });
}

/** Fills the first step with the values of `lotCreate`. */
async function fillFood() {
	await userEvent.type(
		await screen.findByLabelText("Titre"),
		"Hachis parmentier",
	);
	await userEvent.click(screen.getByLabelText("Catégorie"));
	await userEvent.click(
		await screen.findByRole("option", { name: "Plat cuisiné" }),
	);
	await userEvent.type(screen.getByLabelText("Quantité"), "30");
	await userEvent.click(screen.getByRole("radio", { name: "Portions" }));
	await userEvent.click(screen.getByRole("radio", { name: "Réfrigéré" }));
	await userEvent.click(screen.getByRole("checkbox", { name: "Lait" }));
	await userEvent.click(screen.getByRole("checkbox", { name: "Gluten" }));
}

function next() {
	return userEvent.click(screen.getByRole("button", { name: "Suivant" }));
}

/** Fills both steps with the values of `lotCreate`. */
async function fillForm() {
	await fillFood();
	await next();
	await screen.findByRole("heading", { name: "La collecte" });
	setDate("Date limite de consommation", "2026-11-04");
	setDate("Début du créneau", "2026-11-03T14:00");
	setDate("Fin du créneau", "2026-11-03T16:00");
}

function submit() {
	return userEvent.click(
		screen.getByRole("button", { name: "Publier le lot" }),
	);
}

describe("PublishLotPage", () => {
	it("publishes the lot, then goes back to the list of lots", async () => {
		const success = vi.spyOn(toast, "success");
		const fetchMock = mockFetch(jsonResponse(201, availableLot));
		const router = renderPage();

		await fillForm();
		await submit();

		await waitFor(() =>
			expect(router.state.location.pathname).toBe("/supplier"),
		);
		expect(sentBody(fetchMock)).toEqual(lotCreate);
		expect(success).toHaveBeenCalledWith("« Hachis parmentier » est publié.");
	});

	it("keeps the lot divisible unless the supplier unchecks it", async () => {
		const fetchMock = mockFetch(jsonResponse(201, availableLot));
		renderPage();

		await fillFood();
		const divisible = screen.getByRole("checkbox", { name: "Lot divisible" });
		expect(divisible).toBeChecked();
		await userEvent.click(divisible);
		await next();
		await screen.findByRole("heading", { name: "La collecte" });
		setDate("Date limite de consommation", "2026-11-04");
		setDate("Début du créneau", "2026-11-03T14:00");
		setDate("Fin du créneau", "2026-11-03T16:00");
		await submit();

		await waitFor(() =>
			expect(sentBody(fetchMock)).toEqual({ ...lotCreate, divisible: false }),
		);
	});

	it("stays on the food step until it is complete", async () => {
		renderPage();

		await screen.findByLabelText("Titre");
		await next();

		expect(
			await screen.findByText("Le titre doit contenir au moins 3 caractères."),
		).toBeInTheDocument();
		expect(screen.getByText("Choisissez une catégorie.")).toBeInTheDocument();
		expect(screen.getByText("Indiquez la quantité.")).toBeInTheDocument();
		expect(screen.getByText("Choisissez une unité.")).toBeInTheDocument();
		expect(
			screen.getByText("Choisissez le mode de conservation."),
		).toBeInTheDocument();
		expect(screen.getByRole("listitem", { current: "step" })).toHaveTextContent(
			"Les denrées",
		);
		expect(
			screen.queryByLabelText("Date limite de consommation"),
		).not.toBeInTheDocument();
	});

	it("shows what is missing in the pickup without sending anything", async () => {
		const fetchMock = mockFetch(jsonResponse(201, availableLot));
		renderPage();

		await fillFood();
		await next();
		await screen.findByRole("heading", { name: "La collecte" });
		// The pickup starts without errors: they show when the supplier tries to publish.
		expect(
			screen.queryByText("Indiquez le début du créneau."),
		).not.toBeInTheDocument();
		await submit();

		expect(
			await screen.findByText("Indiquez la date limite de consommation."),
		).toBeInTheDocument();
		expect(
			screen.getByText("Indiquez le début du créneau."),
		).toBeInTheDocument();
		expect(screen.getByText("Indiquez la fin du créneau.")).toBeInTheDocument();
		expect(fetchMock).not.toHaveBeenCalled();
	});

	it("goes back to the food step with what was typed", async () => {
		renderPage();

		await fillFood();
		await next();
		await userEvent.click(
			await screen.findByRole("button", { name: "Les denrées" }),
		);

		expect(await screen.findByLabelText("Titre")).toHaveValue(
			"Hachis parmentier",
		);
		expect(screen.getByRole("radio", { name: "Réfrigéré" })).toBeChecked();
	});

	it("lists the fields the API refused (422)", async () => {
		mockFetch(
			jsonResponse(422, {
				code: "validation_error",
				message: "Certains champs sont invalides.",
				details: [
					{
						field: "pickup_end",
						message: "doit être au plus tard à la fin du jour de la DLC",
					},
				],
			}),
		);
		renderPage();

		await fillForm();
		await submit();

		const alert = await screen.findByRole("alert");
		expect(alert).toHaveTextContent("Certaines informations ont été refusées");
		expect(alert).toHaveTextContent(
			"Fin du créneau : doit être au plus tard à la fin du jour de la DLC",
		);
	});

	it("says so when the server cannot be reached", async () => {
		globalThis.fetch = vi.fn<typeof fetch>().mockRejectedValue(new TypeError());
		renderPage();

		await fillForm();
		await submit();

		expect(await screen.findByRole("alert")).toHaveTextContent(
			"Impossible de joindre le serveur. Vérifiez votre connexion.",
		);
	});

	it("drops the request error once the supplier changes step", async () => {
		globalThis.fetch = vi.fn<typeof fetch>().mockRejectedValue(new TypeError());
		renderPage();

		await fillForm();
		await submit();
		await screen.findByRole("alert");
		await userEvent.click(screen.getByRole("button", { name: "Les denrées" }));
		await next();

		await screen.findByRole("heading", { name: "La collecte" });
		expect(screen.queryByRole("alert")).not.toBeInTheDocument();
	});

	it("sends back to the supplier login once the session has expired", async () => {
		const info = vi.spyOn(toast, "info");
		useAuthStore.setState({ tokens: null });
		const router = renderPage();

		await fillForm();
		await submit();

		await waitFor(() => expect(router.state.location.pathname).toBe("/login"));
		expect(router.state.location.search).toEqual({ role: "supplier" });
		expect(info).toHaveBeenCalledWith(
			"Votre session a expiré. Reconnectez-vous.",
			expect.anything(),
		);
	});
});
