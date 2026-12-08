import { createFileRoute } from "@tanstack/react-router";

import { PublishLotPage } from "@/features/supplier/publish-lot-page";

export const Route = createFileRoute("/supplier/lots/new")({
	head: () => ({ meta: [{ title: "Publier un lot - Gaspirator" }] }),
	component: PublishLotPage,
});
