import { createFileRoute } from "@tanstack/react-router";

import { loadSupplierPage } from "@/features/association/association-loader";
import { SupplierPage } from "@/features/association/supplier-page";
import { PageError, PagePending } from "@/features/space/page-states";

export const Route = createFileRoute("/association/suppliers/$supplierId")({
	params: {
		parse: ({ supplierId }) => ({ supplierId: Number(supplierId) }),
		stringify: ({ supplierId }) => ({ supplierId: String(supplierId) }),
	},
	loader: ({ params }) => loadSupplierPage(params.supplierId),
	head: ({ loaderData }) => ({
		meta: [
			{ title: `${loaderData?.supplier.name ?? "Fournisseur"} - Gaspirator` },
		],
	}),
	pendingComponent: PagePending,
	errorComponent: PageError,
	component: SupplierRoute,
});

function SupplierRoute() {
	const { account } = Route.useRouteContext();
	const { supplier, lots } = Route.useLoaderData();
	return (
		<SupplierPage
			supplier={supplier}
			lots={lots}
			from={account.association.location}
		/>
	);
}
