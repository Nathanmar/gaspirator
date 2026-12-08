import { createFileRoute } from "@tanstack/react-router";

import { PageError, PagePending } from "@/features/space/page-states";
import { loadSupplierLot } from "@/features/supplier/supplier-loader";
import { SupplierLotPage } from "@/features/supplier/supplier-lot-page";

export const Route = createFileRoute("/supplier/lots/$lotId")({
	params: {
		parse: ({ lotId }) => ({ lotId: Number(lotId) }),
		stringify: ({ lotId }) => ({ lotId: String(lotId) }),
	},
	loader: ({ params }) => loadSupplierLot(params.lotId),
	head: ({ loaderData }) => ({
		meta: [{ title: `${loaderData?.lot.title ?? "Lot"} - Gaspirator` }],
	}),
	pendingComponent: PagePending,
	errorComponent: PageError,
	component: SupplierLotRoute,
});

function SupplierLotRoute() {
	const { lot, reservations } = Route.useLoaderData();
	return <SupplierLotPage lot={lot} reservations={reservations} />;
}
