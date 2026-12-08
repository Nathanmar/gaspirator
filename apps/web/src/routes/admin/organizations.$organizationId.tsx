import { createFileRoute } from "@tanstack/react-router";

import { backOffice } from "@/features/admin/back-office";
import { OrganizationPage } from "@/features/admin/organization-page";
import { PageError, PagePending } from "@/features/space/page-states";

export const Route = createFileRoute("/admin/organizations/$organizationId")({
	params: {
		parse: ({ organizationId }) => ({ organizationId: Number(organizationId) }),
		stringify: ({ organizationId }) => ({
			organizationId: String(organizationId),
		}),
	},
	loader: ({ params }) => backOffice.getOrganization(params.organizationId),
	head: ({ loaderData }) => ({
		meta: [{ title: `${loaderData?.name ?? "Organisation"} - Gaspirator` }],
	}),
	pendingComponent: PagePending,
	errorComponent: PageError,
	component: OrganizationRoute,
});

function OrganizationRoute() {
	return <OrganizationPage organization={Route.useLoaderData()} />;
}
