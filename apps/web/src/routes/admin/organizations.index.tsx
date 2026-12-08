import { createFileRoute } from "@tanstack/react-router";

import { organizationsSearchSchema } from "@/features/admin/admin-loader";
import { backOffice } from "@/features/admin/back-office";
import { OrganizationsPage } from "@/features/admin/organizations-page";
import { PageError, PagePending } from "@/features/space/page-states";

export const Route = createFileRoute("/admin/organizations/")({
	validateSearch: organizationsSearchSchema,
	loaderDeps: ({ search }) => search,
	loader: ({ deps }) => backOffice.listOrganizations(deps),
	head: () => ({ meta: [{ title: "Organisations - Gaspirator" }] }),
	pendingComponent: PagePending,
	errorComponent: PageError,
	component: OrganizationsRoute,
});

function OrganizationsRoute() {
	const page = Route.useLoaderData();
	return (
		<OrganizationsPage
			organizations={page.data}
			total={page.meta.total}
			search={Route.useSearch()}
		/>
	);
}
