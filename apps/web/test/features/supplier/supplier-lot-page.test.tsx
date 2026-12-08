import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { toast } from "sonner";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { Reservation } from "@/features/association/association-api";
import { useAuthStore } from "@/features/auth/auth-store";
import type { Lot } from "@/features/lots/lots-api";
import { SupplierLotPage } from "@/features/supplier/supplier-lot-page";

import { tokens } from "../../fixtures/auth";
import { availableLot, expiredLot } from "../../fixtures/lots";
import {
	lotReservations,
	PICKUP_NOW,
	restosBooking,
} from "../../fixtures/supplier";
import {
	jsonResponse,
	mockFetch,
	requestedPaths,
	sentBody,
} from "../../utils/fetch";
import { renderWithRouter } from "../../utils/render-with-router";

beforeEach(() => {
	vi.useFakeTimers({ toFake: ["Date"] });
	vi.setSystemTime(PICKUP_NOW);
	useAuthStore.setState({ tokens });
});

afterEach(() => {
	vi.useRealTimers();
	vi.restoreAllMocks();
});

function renderPage(
	lot: Lot = availableLot,
	reservations: Reservation[] = lotReservations,
) {
	return renderWithRouter(
		<SupplierLotPage lot={lot} reservations={reservations} />,
		{ path: `/supplier/lots/${lot.id}` },
	);
}

/** The figure shown under a label of the key figures, e.g. "Réservé". */
function figure(label: string) {
	return screen.getByText(label, { selector: "dt" }).nextElementSibling;
}

/** The card of the reservation of an association, in the list "À remettre". */
async function toHandOver(name: string) {
	const list = await screen.findByRole("list", { name: "À remettre" });
	const card = within(list)
		.getAllByRole("listitem")
		.find((item) => item.textContent?.includes(name));
	if (!card) throw new Error(`No reservation of ${name} to hand over`);
	return card;
}

async function enterCode(code: string) {
	const card = await toHandOver("Restos du Cœur Lyon 2");
	await userEvent.click(
		within(card).getByRole("button", { name: "Confirmer la remise" }),
	);
	if (code) {
		await userEvent.type(within(card).getByLabelText("Code de collecte"), code);
	}
	await userEvent.click(
		within(card).getByRole("button", { name: "Valider la remise" }),
	);
	return card;
}

describe("SupplierLotPage", () => {
	it("recalls the lot and how much of it is booked", async () => {
		renderPage();

		expect(
			await screen.findByRole("heading", {
				level: 1,
				name: "Hachis parmentier",
			}),
		).toBeInTheDocument();
		expect(
			screen.getByText("Collecte mar. 3 nov., entre 14:00 et 16:00"),
		).toBeInTheDocument();
		expect(figure("Réservé")).toHaveTextContent("12 sur 30 portions");
		expect(figure("À remettre")).toHaveTextContent("2");
		expect(figure("Remis")).toHaveTextContent("1");
		expect(screen.getByRole("link", { name: /Mes lots/ })).toHaveAttribute(
			"href",
			"/supplier",
		);
	});

	it("lists what is left to hand over by pickup time, then what was handed over", async () => {
		renderPage();

		const list = await screen.findByRole("list", { name: "À remettre" });
		const [first, second] = within(list).getAllByRole("listitem");
		expect(first).toHaveTextContent("Épicerie solidaire de la Croix-Rousse");
		expect(first).toHaveTextContent("2 portions · passage prévu à 14:30");
		expect(second).toHaveTextContent("Restos du Cœur Lyon 2");
		expect(second).toHaveTextContent("8 portions · passage prévu à 15:15");
		expect(
			within(second).getByRole("link", { name: "04 78 00 00 01" }),
		).toHaveAttribute("href", "tel:0478000001");

		const handedOver = within(
			screen.getByRole("list", { name: "Remis" }),
		).getByRole("listitem");
		expect(handedOver).toHaveTextContent("Secours populaire Lyon 3");
		expect(handedOver).toHaveTextContent(
			"2 portions · remis le mar. 3 nov. à 14:05",
		);
		expect(
			within(handedOver).queryByRole("button", { name: "Confirmer la remise" }),
		).not.toBeInTheDocument();
	});

	it("confirms a pickup with the code the association shows", async () => {
		const success = vi.spyOn(toast, "success");
		const fetchMock = mockFetch(
			jsonResponse(200, {
				...restosBooking,
				status: "collected",
				collected_at: "2026-11-03T13:21:00Z",
			}),
		);
		renderPage();

		await enterCode("482 913");

		await waitFor(() =>
			expect(success).toHaveBeenCalledWith(
				"Remise confirmée : 8 portions pour Restos du Cœur Lyon 2.",
			),
		);
		expect(requestedPaths(fetchMock)).toEqual(["/reservations/3/confirm"]);
		expect(sentBody(fetchMock)).toEqual({ pickup_code: "482913" });
	});

	it("puts the focus on the code as soon as it is asked for", async () => {
		renderPage();

		const card = await toHandOver("Restos du Cœur Lyon 2");
		await userEvent.click(
			within(card).getByRole("button", { name: "Confirmer la remise" }),
		);

		expect(within(card).getByLabelText("Code de collecte")).toHaveFocus();
	});

	it("checks the code before sending it", async () => {
		const fetchMock = mockFetch(jsonResponse(200, restosBooking));
		renderPage();

		const card = await enterCode("");
		expect(
			await within(card).findByText("Saisissez le code de collecte."),
		).toBeInTheDocument();

		await userEvent.type(
			within(card).getByLabelText("Code de collecte"),
			"4829",
		);
		expect(
			await within(card).findByText("Le code compte 6 chiffres."),
		).toBeInTheDocument();
		expect(fetchMock).not.toHaveBeenCalled();
	});

	it("says so when the code is wrong (422)", async () => {
		mockFetch(
			jsonResponse(422, {
				code: "validation_error",
				message: "Certains champs sont invalides.",
				details: [
					{ field: "pickup_code", message: "code de collecte incorrect" },
				],
			}),
		);
		renderPage();

		const card = await enterCode("111111");

		expect(await within(card).findByRole("alert")).toHaveTextContent(
			"Code incorrect. Vérifiez-le avec l'association : après 5 erreurs, la remise est bloquée 15 minutes.",
		);
		// The code stays, to fix a digit.
		expect(within(card).getByLabelText("Code de collecte")).toHaveValue(
			"111111",
		);
	});

	it("says when the pickup is blocked after too many wrong codes (429)", async () => {
		mockFetch(
			jsonResponse(429, {
				code: "too_many_requests",
				message:
					"Trop de codes incorrects : la confirmation de cette réservation est bloquée.",
			}),
		);
		renderPage();

		const card = await enterCode("111111");

		expect(await within(card).findByRole("alert")).toHaveTextContent(
			"Trop de codes incorrects : la remise est bloquée pendant 15 minutes au plus. Réessayez plus tard.",
		);
	});

	it("tells when the reservation was already handed over (409)", async () => {
		const info = vi.spyOn(toast, "info");
		mockFetch(
			jsonResponse(409, {
				code: "conflict",
				message: "Cette réservation a déjà été collectée.",
			}),
		);
		renderPage();

		await enterCode("482913");

		await waitFor(() =>
			expect(info).toHaveBeenCalledWith(
				"Cette réservation a déjà été collectée.",
			),
		);
	});

	it("closes the code entry on cancel", async () => {
		renderPage();

		const card = await toHandOver("Restos du Cœur Lyon 2");
		await userEvent.click(
			within(card).getByRole("button", { name: "Confirmer la remise" }),
		);
		await userEvent.click(
			within(card).getByRole("button", { name: "Annuler" }),
		);

		expect(
			within(card).queryByLabelText("Code de collecte"),
		).not.toBeInTheDocument();
		expect(
			within(card).getByRole("button", { name: "Confirmer la remise" }),
		).toBeInTheDocument();
	});

	it("waits for bookings when there is none yet", async () => {
		renderPage(availableLot, []);

		expect(
			await screen.findByText("Aucune réservation pour l'instant."),
		).toBeInTheDocument();
		expect(
			screen.queryByRole("list", { name: "À remettre" }),
		).not.toBeInTheDocument();
	});

	it("says when a lot ended without any booking", async () => {
		renderPage(expiredLot, []);

		expect(
			await screen.findByText("Ce lot n'a pas été réservé à temps."),
		).toBeInTheDocument();
	});
});
