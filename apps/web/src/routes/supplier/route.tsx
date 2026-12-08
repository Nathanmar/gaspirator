import { createFileRoute, Outlet } from "@tanstack/react-router";

import { SpaceLayout } from "@/components/space-layout";
import { requireLogin } from "@/features/auth/auth-guard";
import { PageError, PagePending } from "@/features/space/page-states";
import { loadSupplierAccount } from "@/features/supplier/supplier-loader";

// Layout of the supplier space: checks the session and the supplier once, before the pages below
// load their own data.
export const Route = createFileRoute("/supplier")({
	beforeLoad: async () => {
		requireLogin("supplier");
		return { account: await loadSupplierAccount() };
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
