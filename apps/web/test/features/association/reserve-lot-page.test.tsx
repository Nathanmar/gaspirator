import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { toast } from "sonner";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ReserveLotPage } from "@/features/association/reserve-lot-page";
import { useAuthStore } from "@/features/auth/auth-store";
import type { Lot } from "@/features/lots/lots-api";

import { soonReservation } from "../../fixtures/association";
import { tokens } from "../../fixtures/auth";
import { availableLot, NOW } from "../../fixtures/lots";
import {
	jsonResponse,
	mockFetch,
	requestedPaths,
	sentBody,
} from "../../utils/fetch";
import { renderWithRouter } from "../../utils/render-with-router";

beforeEach(() => {
	vi.useFakeTimers({ toFake: ["Date"] });
	vi.setSystemTime(NOW);
	useAuthStore.setState({ tokens });
});

afterEach(() => {
	vi.useRealTimers();
	vi.restoreAllMocks();
});

// Taken whole, by a single association.
const yoghurts: Lot = {
	...availableLot,
	id: 43,
	title: "Yaourts nature",
	quantity: 24,
	remaining_quantity: 24,
	unit: "pieces",
	divisible: false,
};

function renderPage(lot: Lot = availableLot) {
	return renderWithRouter(<ReserveLotPage lot={lot} />, {
		path: `/association/lots/${lot.id}`,
	});
}

// Dates may hold non-breaking spaces: compare with plain ones.
const labelOf = (radio: HTMLElement) =>
	radio.closest("label")?.textContent?.replace(/\s/g, " ");

function submit() {
	return userEvent.click(screen.getByRole("button", { name: "Réserver" }));
}

describe("ReserveLotPage", () => {
	it("recalls the lot and leads back to its supplier", async () => {
		renderPage();

		expect(
			await screen.findByRole("heading", {
				level: 1,
				name: "Hachis parmentier",
			}),
		).toBeInTheDocument();
		expect(
			screen.getByText("18 portions disponibles sur 30"),
		).toBeInTheDocument();
		expect(
			screen.getByText("Collecte mar. 3 nov., entre 14:00 et 16:00"),
		).toBeInTheDocument();
		expect(
			screen.getByRole("link", { name: /Cantine du lycée Ampère/ }),
		).toHaveAttribute("href", "/association/suppliers/3");
	});

	it("books the chosen quantity at the chosen time, then opens the pickup code", async () => {
		const success = vi.spyOn(toast, "success");
		const fetchMock = mockFetch(jsonResponse(201, soonReservation));
		const router = renderPage();

		await userEvent.type(await screen.findByLabelText("Quantité"), "12");
		await userEvent.click(screen.getByRole("radio", { name: "15:15" }));
		await submit();

		await waitFor(() =>
			expect(router.state.location.pathname).toBe(
				"/association/reservations/3",
			),
		);
		expect(requestedPaths(fetchMock)).toEqual(["/lots/41/reservations"]);
		expect(sentBody(fetchMock)).toEqual({
			quantity: 12,
			pickup_at: "2026-11-03T14:15:00.000Z",
		});
		expect(success).toHaveBeenCalledWith("Lot réservé : Hachis parmentier.");
	});

	it("offers every quarter of an hour of the pickup window", async () => {
		renderPage();

		const times = within(
			await screen.findByRole("group", { name: "Heure de passage" }),
		).getAllByRole("radio");
		expect(times.map(labelOf)).toEqual([
			"14:00",
			"14:15",
			"14:30",
			"14:45",
			"15:00",
			"15:15",
			"15:30",
			"15:45",
			"16:00",
		]);
	});

	it("takes everything left with one tap", async () => {
		renderPage();

		await userEvent.click(
			await screen.findByRole("button", { name: /Tout prendre/ }),
		);

		expect(screen.getByLabelText("Quantité")).toHaveValue("18");
	});

	it("shows what is missing or too much without sending anything", async () => {
		const fetchMock = mockFetch(jsonResponse(201, soonReservation));
		renderPage();

		await screen.findByLabelText("Quantité");
		await submit();
		expect(
			await screen.findByText("Indiquez la quantité."),
		).toBeInTheDocument();
		expect(
			screen.getByText("Choisissez une heure de passage."),
		).toBeInTheDocument();

		await userEvent.type(screen.getByLabelText("Quantité"), "20");
		expect(
			await screen.findByText("Il ne reste que 18 portions."),
		).toBeInTheDocument();
		expect(fetchMock).not.toHaveBeenCalled();
	});

	it("books a lot taken whole without asking for a quantity", async () => {
		const fetchMock = mockFetch(jsonResponse(201, soonReservation));
		renderPage(yoghurts);

		expect(
			await screen.findByText("Lot entier : 24 pièces"),
		).toBeInTheDocument();
		expect(screen.queryByLabelText("Quantité")).not.toBeInTheDocument();
		await userEvent.click(screen.getByRole("radio", { name: "14:30" }));
		await submit();

		await waitFor(() =>
			expect(sentBody(fetchMock)).toEqual({
				pickup_at: "2026-11-03T13:30:00.000Z",
			}),
		);
	});

	it("asks for the day first when the window spans several days", async () => {
		const fetchMock = mockFetch(jsonResponse(201, soonReservation));
		renderPage({
			...yoghurts,
			pickup_start: "2026-11-03T13:00:00Z",
			pickup_end: "2026-11-04T09:00:00Z",
		});

		const days = await screen.findByRole("group", { name: "Jour de passage" });
		expect(within(days).getAllByRole("radio").map(labelOf)).toEqual([
			"mar. 3 nov.",
			"mer. 4 nov.",
		]);
		await userEvent.click(screen.getByRole("radio", { name: "mer. 4 nov." }));
		await userEvent.click(screen.getByRole("radio", { name: "09:30" }));
		await submit();

		await waitFor(() =>
			expect(sentBody(fetchMock)).toEqual({
				pickup_at: "2026-11-04T08:30:00.000Z",
			}),
		);
	});

	it("says so when another association took the lot meanwhile (409)", async () => {
		mockFetch(
			jsonResponse(409, {
				code: "conflict",
				message: "Il ne reste que 5 portions sur ce lot.",
			}),
		);
		renderPage();

		await userEvent.type(await screen.findByLabelText("Quantité"), "12");
		await userEvent.click(screen.getByRole("radio", { name: "14:00" }));
		await submit();

		expect(await screen.findByRole("alert")).toHaveTextContent(
			"Il ne reste que 5 portions sur ce lot.",
		);
	});
});
