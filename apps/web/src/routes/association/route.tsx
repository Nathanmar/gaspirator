import { createFileRoute, Outlet } from "@tanstack/react-router";

import { SpaceLayout } from "@/components/space-layout";
import { loadAssociationAccount } from "@/features/association/association-loader";
import { requireLogin } from "@/features/auth/auth-guard";
import { PageError, PagePending } from "@/features/space/page-states";

// Layout of the association space: checks the session and the association once, before the
// pages below load their own data.
export const Route = createFileRoute("/association")({
	beforeLoad: async () => {
		requireLogin("association");
		return { account: await loadAssociationAccount() };
	},
	pendingComponent: () => (
		<SpaceLayout>
			<PagePending />
		</SpaceLayout>
	),
	errorComponent: (props) => (
		<SpaceLayout>
			<PageError {...props} />
		</SpaceLayout>
	),
	component: () => (
		<SpaceLayout>
			<Outlet />
		</SpaceLayout>
	),
});
