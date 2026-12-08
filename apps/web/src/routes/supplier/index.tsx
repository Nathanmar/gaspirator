import { createFileRoute } from "@tanstack/react-router";

import { PageError, PagePending } from "@/features/space/page-states";
import { SupplierHome } from "@/features/supplier/supplier-home";
import { loadSupplierLots } from "@/features/supplier/supplier-loader";

export const Route = createFileRoute("/supplier/")({
	loader: loadSupplierLots,
	head: () => ({ meta: [{ title: "Espace fournisseur - Gaspirator" }] }),
	pendingComponent: PagePending,
	errorComponent: PageError,
	component: SupplierHomeRoute,
});

function SupplierHomeRoute() {
	const { account } = Route.useRouteContext();
	const lots = Route.useLoaderData();
	return <SupplierHome data={{ ...account, lots }} />;
}
