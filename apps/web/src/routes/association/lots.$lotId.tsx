import { createFileRoute } from "@tanstack/react-router";

import { loadLotToReserve } from "@/features/association/association-loader";
import { ReserveLotPage } from "@/features/association/reserve-lot-page";
import { PageError, PagePending } from "@/features/space/page-states";

export const Route = createFileRoute("/association/lots/$lotId")({
	params: {
		parse: ({ lotId }) => ({ lotId: Number(lotId) }),
		stringify: ({ lotId }) => ({ lotId: String(lotId) }),
	},
	loader: ({ params }) => loadLotToReserve(params.lotId),
	head: ({ loaderData }) => ({
		meta: [{ title: `Réserver ${loaderData?.title ?? "un lot"} - Gaspirator` }],
	}),
	pendingComponent: PagePending,
	errorComponent: PageError,
	component: ReserveLotRoute,
});

function ReserveLotRoute() {
	return <ReserveLotPage lot={Route.useLoaderData()} />;
}
