import {
	createMemoryHistory,
	createRootRoute,
	createRoute,
	createRouter,
	defaultStringifySearch,
	RouterProvider,
} from "@tanstack/react-router";
import { render } from "@testing-library/react";
import type { ReactNode } from "react";

/**
 * Renders `ui` at `path` inside an in-memory router, so `Link` and `useNavigate` work. `search`
 * starts the address with those search params, as the page would get them from its route.
 * Any other path renders nothing: after a navigation, check `router.state.location`.
 */
export function renderWithRouter(
	ui: ReactNode,
	{
		path = "/",
		search,
	}: { path?: string; search?: Record<string, unknown> } = {},
) {
	const rootRoute = createRootRoute();
	const pageRoute = createRoute({
		getParentRoute: () => rootRoute,
		path,
		component: () => ui,
	});
	const otherRoutes = createRoute({
		getParentRoute: () => rootRoute,
		path: "$",
	});

	const router = createRouter({
		routeTree: rootRoute.addChildren([pageRoute, otherRoutes]),
		history: createMemoryHistory({
			initialEntries: [search ? path + defaultStringifySearch(search) : path],
		}),
	});
	render(<RouterProvider router={router} />);
	return router;
}
