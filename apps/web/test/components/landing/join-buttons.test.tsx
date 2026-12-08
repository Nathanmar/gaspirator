import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";

import { JoinButtons } from "@/components/landing/join-buttons";
import { useAuthStore } from "@/features/auth/auth-store";

import { associationMe, supplierMe } from "../../fixtures/association";
import { tokens } from "../../fixtures/auth";
import { jsonResponse, mockApi } from "../../utils/fetch";
import { renderWithRouter } from "../../utils/render-with-router";

beforeEach(() => {
	useAuthStore.setState({ tokens: null });
});

describe("JoinButtons", () => {
	it("sends a visitor to the login page of each space", async () => {
		renderWithRouter(<JoinButtons />);

		expect(
			await screen.findByRole("link", { name: /Je suis fournisseur/ }),
		).toHaveAttribute("href", "/login?role=supplier");
		expect(
			screen.getByRole("link", { name: /Je suis une association/ }),
		).toHaveAttribute("href", "/login?role=association");
	});

	it.each([
		["association", associationMe, "/association"],
		["supplier", supplierMe, "/supplier"],
	])("opens the space of a logged-in %s", async (_, me, path) => {
		useAuthStore.setState({ tokens });
		mockApi({ "/me": jsonResponse(200, me) });
		const router = renderWithRouter(<JoinButtons />);

		await userEvent.click(
			await screen.findByRole("button", { name: /Accéder à mon espace/ }),
		);

		await waitFor(() => expect(router.state.location.pathname).toBe(path));
		expect(
			screen.queryByRole("link", { name: /Je suis/ }),
		).not.toBeInTheDocument();
	});
});
