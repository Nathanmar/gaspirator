import { createFileRoute } from "@tanstack/react-router";

import { loadReservation } from "@/features/association/association-loader";
import { ReservationPage } from "@/features/association/reservation-page";
import { PageError, PagePending } from "@/features/space/page-states";

export const Route = createFileRoute(
	"/association/reservations/$reservationId",
)({
	params: {
		parse: ({ reservationId }) => ({ reservationId: Number(reservationId) }),
		stringify: ({ reservationId }) => ({
			reservationId: String(reservationId),
		}),
	},
	loader: ({ params }) => loadReservation(params.reservationId),
	head: ({ loaderData }) => ({
		meta: [{ title: `${loaderData?.lot.title ?? "Collecte"} - Gaspirator` }],
	}),
	pendingComponent: PagePending,
	errorComponent: PageError,
	component: ReservationRoute,
});

function ReservationRoute() {
	return <ReservationPage reservation={Route.useLoaderData()} />;
}
