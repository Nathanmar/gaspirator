import { createFileRoute, Outlet } from "@tanstack/react-router";

import { AdminLayout } from "@/features/admin/admin-layout";
import {
	loadAdminAccount,
	loadPendingRequests,
} from "@/features/admin/admin-loader";
import { requireLogin } from "@/features/auth/auth-guard";
import { PageError, PagePending } from "@/features/space/page-states";

const shellClass =
	"landing min-h-svh bg-ink px-5 py-10 font-display text-cream";

// Layout of the back-office: checks the session and the admin role once, and loads the pending
// registration requests, counted in the navigation and listed by the pages below.
export const Route = createFileRoute("/admin")({
	beforeLoad: async () => {
		requireLogin("admin");
		return { account: await loadAdminAccount() };
	},
	loader: loadPendingRequests,
	head: () => ({ meta: [{ title: "Back-office - Gaspirator" }] }),
	pendingComponent: () => (
		<div className={shellClass}>
			<PagePending />
		</div>
	),
	errorComponent: (props) => (
		<div className={shellClass}>
			<PageError {...props} />
		</div>
	),
	component: AdminRoute,
});

function AdminRoute() {
	const { account } = Route.useRouteContext();
	const requests = Route.useLoaderData();
	return (
		<AdminLayout account={account} pendingCount={requests.meta.total}>
			<Outlet />
		</AdminLayout>
	);
}
