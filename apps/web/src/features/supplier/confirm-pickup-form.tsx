import { revalidateLogic, useForm } from "@tanstack/react-form";
import { useNavigate, useRouter } from "@tanstack/react-router";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { BoundTextField } from "@/components/bound-fields";
import { FormAlert, SubmitButton } from "@/components/form-controls";
import type { Reservation } from "@/features/association/association-api";
import { loginSearch } from "@/features/auth/auth-guard";
import { SessionExpiredError } from "@/features/auth/authorized-request";
import { ApiError, errorMessage } from "@/lib/api-client";
import { formatQuantity } from "@/lib/format";

import { pickupConfirmationSchema } from "./pickup-confirmation-schema";
import { confirmReservation, type PickupConfirmation } from "./supplier-api";

const ERROR_MESSAGES = {
	422: "Code incorrect. Vérifiez-le avec l'association : après 5 erreurs, la remise est bloquée 15 minutes.",
	// The API sends the time left in `Retry-After`, a header the browser cannot read cross-origin.
	429: "Trop de codes incorrects : la remise est bloquée pendant 15 minutes au plus. Réessayez plus tard.",
};

/** Code entry of a reservation, opened from its card when the association comes to collect it. */
export function ConfirmPickupForm({
	reservation,
	onCancel,
}: {
	reservation: Reservation;
	onCancel: () => void;
}) {
	const navigate = useNavigate();
	const router = useRouter();
	const [error, setError] = useState<ReactNode>(null);
	const codeRef = useRef<HTMLInputElement>(null);

	useEffect(() => {
		codeRef.current?.focus();
	}, []);

	// The lot page shows the reservation as handed over, the list of lots its new status.
	const reload = () =>
		router.invalidate({
			filter: (match) =>
				match.routeId === "/supplier/lots/$lotId" ||
				match.routeId === "/supplier/",
		});

	async function confirm(confirmation: PickupConfirmation) {
		setError(null);
		try {
			await confirmReservation(reservation.id, confirmation);
		} catch (failure) {
			if (failure instanceof SessionExpiredError) {
				toast.info(failure.message, { id: "session-expired" });
				await navigate({ to: "/login", search: loginSearch("supplier") });
				return;
			}
			// Already handed over, e.g. from another device.
			if (failure instanceof ApiError && failure.status === 409) {
				toast.info(failure.message);
				await reload();
				return;
			}
			setError(errorMessage(failure, ERROR_MESSAGES));
			return;
		}
		const { association, lot, quantity } = reservation;
		toast.success(
			`Remise confirmée : ${formatQuantity(quantity, lot.unit)} pour ${association.name}.`,
		);
		await reload();
	}

	const form = useForm({
		defaultValues: { pickup_code: "" },
		validationLogic: revalidateLogic(),
		validators: { onDynamic: pickupConfirmationSchema },
		onSubmit: ({ value }) => confirm(pickupConfirmationSchema.parse(value)),
	});

	return (
		<form
			noValidate
			className="border-t border-cream/10 pt-4"
			onSubmit={(e) => {
				e.preventDefault();
				void form.handleSubmit();
			}}
		>
			{/* Six digits: on a wide card, a narrow block in the middle rather than a full-width field. */}
			<div className="mx-auto flex w-full max-w-sm flex-col gap-4">
				<form.Field name="pickup_code">
					{(field) => (
						<BoundTextField
							field={field}
							idPrefix={`reservation-${reservation.id}`}
							label="Code de collecte"
							ref={codeRef}
							inputMode="numeric"
							autoComplete="off"
							className="h-14 text-center text-2xl font-bold tracking-[0.3em] tabular-nums"
						/>
					)}
				</form.Field>

				{error && <FormAlert>{error}</FormAlert>}

				<div className="flex flex-col gap-2">
					<form.Subscribe selector={(state) => state.isSubmitting}>
						{(isSubmitting) => (
							<SubmitButton pending={isSubmitting} pendingLabel="Vérification…">
								Valider la remise
							</SubmitButton>
						)}
					</form.Subscribe>
					<button
						type="button"
						onClick={onCancel}
						className="h-11 rounded-full px-4 text-sm font-semibold text-cream/70 transition-colors hover:text-cream"
					>
						Annuler
					</button>
				</div>
			</div>
		</form>
	);
}
