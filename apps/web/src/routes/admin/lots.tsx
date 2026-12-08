import { createFileRoute } from "@tanstack/react-router";

import { lotsSearchSchema } from "@/features/admin/admin-loader";
import { backOffice } from "@/features/admin/back-office";
import { LotsPage } from "@/features/admin/lots-page";
import { PageError, PagePending } from "@/features/space/page-states";

export const Route = createFileRoute("/admin/lots")({
	validateSearch: lotsSearchSchema,
	loaderDeps: ({ search }) => search,
	loader: ({ deps }) => backOffice.listLots(deps),
	head: () => ({ meta: [{ title: "Lots - Gaspirator" }] }),
	pendingComponent: PagePending,
	errorComponent: PageError,
	component: LotsRoute,
});

function LotsRoute() {
	const page = Route.useLoaderData();
	return (
		<LotsPage
			lots={page.data}
			total={page.meta.total}
			search={Route.useSearch()}
		/>
	);
}
