import { useNavigate, useRouter } from "@tanstack/react-router";
import { type ReactNode, useState } from "react";
import { toast } from "sonner";

import { submitErrorContent } from "@/components/submit-error";
import { SessionExpiredError } from "@/features/auth/authorized-request";
import { LotForm } from "@/features/lots/lot-form";
import { createLot, type LotCreate } from "@/features/lots/lots-api";
import { BackLink, pageTitleClass } from "@/features/space/space-ui";

// Fields of a 422, as labelled in the form.
const FIELD_LABELS: Record<string, string> = {
	title: "Titre",
	category: "Catégorie",
	quantity: "Quantité",
	unit: "Unité",
	divisible: "Lot divisible",
	storage: "Conservation",
	allergens: "Allergènes",
	use_by_date: "Date limite de consommation",
	pickup_start: "Début du créneau",
	pickup_end: "Fin du créneau",
};

export function PublishLotPage() {
	const navigate = useNavigate();
	const router = useRouter();
	const [error, setError] = useState<ReactNode>(null);

	async function handleSubmit(lot: LotCreate) {
		setError(null);
		try {
			await createLot(lot);
		} catch (failure) {
			if (failure instanceof SessionExpiredError) {
				toast.info(failure.message, { id: "session-expired" });
				await navigate({ to: "/login", search: { role: "supplier" } });
				return;
			}
			setError(
				submitErrorContent(failure, {
					fieldLabel: (field) => FIELD_LABELS[field] ?? field,
				}),
			);
			return;
		}
		toast.success(`« ${lot.title} » est publié.`);
		// The cached list of lots predates this one: load it again instead of showing it stale.
		void router.invalidate({
			filter: (match) => match.routeId === "/supplier/",
			forcePending: true,
		});
		await navigate({ to: "/supplier" });
	}

	return (
		// Large screens: the way back sits at the left edge of the page, the title at the very top.
		<div className="relative flex flex-1 flex-col gap-2">
			<div className="lg:absolute lg:top-0 lg:left-0">
				<BackLink to="/supplier">Mes lots</BackLink>
			</div>
			<LotForm
				error={error}
				onSubmit={handleSubmit}
				onStepChange={() => setError(null)}
				header={
					<div>
						<h1 className={pageTitleClass}>Publier un lot</h1>
						<p className="mt-1 text-cream/70">
							Les associations autour de vous le verront dès sa publication.
						</p>
					</div>
				}
			/>
		</div>
	);
}
