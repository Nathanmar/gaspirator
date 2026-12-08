import { createFileRoute } from "@tanstack/react-router";

import { reservationsSearchSchema } from "@/features/admin/admin-loader";
import { backOffice } from "@/features/admin/back-office";
import { ReservationsPage } from "@/features/admin/reservations-page";
import { PageError, PagePending } from "@/features/space/page-states";

export const Route = createFileRoute("/admin/reservations")({
	validateSearch: reservationsSearchSchema,
	loaderDeps: ({ search }) => search,
	loader: ({ deps }) => backOffice.listReservations(deps),
	head: () => ({ meta: [{ title: "Réservations - Gaspirator" }] }),
	pendingComponent: PagePending,
	errorComponent: PageError,
	component: ReservationsRoute,
});

function ReservationsRoute() {
	const page = Route.useLoaderData();
	return (
		<ReservationsPage
			reservations={page.data}
			total={page.meta.total}
			search={Route.useSearch()}
		/>
	);
}
