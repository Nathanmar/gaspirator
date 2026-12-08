import { createFileRoute, getRouteApi } from "@tanstack/react-router";

import { loadPlatformStats } from "@/features/admin/admin-loader";
import { OverviewPage } from "@/features/admin/overview-page";
import { PageError, PagePending } from "@/features/space/page-states";

const adminRoute = getRouteApi("/admin");

export const Route = createFileRoute("/admin/")({
	loader: loadPlatformStats,
	pendingComponent: PagePending,
	errorComponent: PageError,
	component: OverviewRoute,
});

function OverviewRoute() {
	const { account } = Route.useRouteContext();
	const requests = adminRoute.useLoaderData();
	return (
		<OverviewPage
			firstname={account.firstname}
			requests={requests.data}
			total={requests.meta.total}
			platform={Route.useLoaderData()}
		/>
	);
}
