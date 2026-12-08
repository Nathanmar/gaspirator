import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";

import { AdminLayout } from "@/features/admin/admin-layout";
import { useAuthStore } from "@/features/auth/auth-store";

import { tokens } from "../../fixtures/auth";
import { mockFetch } from "../../utils/fetch";
import { renderWithRouter } from "../../utils/render-with-router";

const account = {
	firstname: "Marie",
	lastname: "Dupont",
	email: "marie.dupont@example.org",
};

beforeEach(() => {
	useAuthStore.setState({ tokens });
});

function renderLayout() {
	return renderWithRouter(
		<AdminLayout account={account} pendingCount={3}>
			<p>Contenu</p>
		</AdminLayout>,
		{ path: "/admin" },
	);
}

describe("AdminLayout", () => {
	it("shows the page next to the back-office navigation", async () => {
		renderLayout();

		expect(await screen.findByText("Contenu")).toBeInTheDocument();
		const nav = screen.getByRole("navigation", { name: "Back-office" });
		expect(
			within(nav).getByRole("link", { name: "Vue d'ensemble" }),
		).toHaveAttribute("href", "/admin");
	});

	it("counts the pending requests in the navigation", async () => {
		renderLayout();

		expect(
			await screen.findByRole("link", { name: /Demandes d'inscription/ }),
		).toHaveTextContent("3");
	});

	it("marks the sections the API does not serve yet as mocked", async () => {
		renderLayout();

		for (const name of ["Organisations", "Lots", "Réservations"]) {
			expect(
				await screen.findByRole("link", { name: new RegExp(name) }),
			).toHaveTextContent("MOCKED");
		}
		expect(
			screen.getByRole("link", { name: /Demandes d'inscription/ }),
		).not.toHaveTextContent("MOCKED");
	});

	it("shows who is logged in and logs out to the home page", async () => {
		mockFetch(new Response(null, { status: 204 }));
		const router = renderLayout();

		expect(await screen.findByText("Marie Dupont")).toBeInTheDocument();
		await userEvent.click(
			screen.getByRole("button", { name: "Se déconnecter" }),
		);

		await waitFor(() => expect(router.state.location.pathname).toBe("/"));
		expect(useAuthStore.getState().tokens).toBeNull();
	});
});
