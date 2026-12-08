import { useNavigate, useRouter } from "@tanstack/react-router";
import { type ReactNode, useState } from "react";
import { toast } from "sonner";

import { submitErrorContent } from "@/components/submit-error";
import { SessionExpiredError } from "@/features/auth/authorized-request";
import { LotForm } from "@/features/lots/lot-form";
import { createLot, type LotCreate } from "@/features/lots/lots-api";
import {
	BackLink,
	eyebrowClass,
	pageTitleClass,
} from "@/features/space/space-ui";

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
		<div className="max-w-2xl">
			<BackLink to="/supplier">Mes lots</BackLink>

			<p className={`mt-6 ${eyebrowClass}`}>Nouveau lot</p>
			<h1 className={pageTitleClass}>Publier un lot</h1>
			<p className="mt-4 text-base leading-snug text-cream/70 md:text-lg">
				Les associations autour de vous le verront dès sa publication.
			</p>

			<div className="mt-10">
				<LotForm error={error} onSubmit={handleSubmit} />
			</div>
		</div>
	);
}
