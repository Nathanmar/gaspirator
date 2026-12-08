import { createFileRoute, getRouteApi } from "@tanstack/react-router";

import { requestsSearchSchema } from "@/features/admin/admin-loader";
import { RegistrationRequestsPage } from "@/features/admin/registration-requests-page";

const adminRoute = getRouteApi("/admin");

export const Route = createFileRoute("/admin/registration-requests")({
	validateSearch: requestsSearchSchema,
	head: () => ({ meta: [{ title: "Demandes d'inscription - Gaspirator" }] }),
	component: RegistrationRequestsRoute,
});

function RegistrationRequestsRoute() {
	const requests = adminRoute.useLoaderData();
	return (
		<RegistrationRequestsPage
			requests={requests.data}
			total={requests.meta.total}
			search={Route.useSearch()}
		/>
	);
}
