import { revalidateLogic, useForm } from "@tanstack/react-form";
import { useNavigate, useRouter } from "@tanstack/react-router";
import { CalendarClock, Clock } from "lucide-react";
import { type ReactNode, useMemo, useState } from "react";
import { toast } from "sonner";

import { BoundTextField, firstError } from "@/components/bound-fields";
import {
	FormAlert,
	PillRadioGroup,
	SubmitButton,
} from "@/components/form-controls";
import { submitErrorContent } from "@/components/submit-error";
import { SessionExpiredError } from "@/features/auth/authorized-request";
import { LotImage } from "@/features/lots/lot-image";
import type { Lot } from "@/features/lots/lots-api";
import {
	BackLink,
	cardClass,
	EmptyState,
	eyebrowClass,
	pageTitleClass,
} from "@/features/space/space-ui";
import { ApiError } from "@/lib/api-client";
import {
	formatAmount,
	formatDate,
	formatPickupWindow,
	formatQuantity,
	formatTime,
} from "@/lib/format";
import { LOT_CATEGORY_LABELS, STORAGE_LABELS } from "@/lib/labels";
import { localDate } from "@/lib/local-time";
import { cn } from "@/lib/utils";

import { createReservation, type ReservationCreate } from "./association-api";
import { pickupSlots } from "./pickup-slots";
import { reservationSchema } from "./reservation-schema";

// Fields of a 422, as labelled in the form.
const FIELD_LABELS: Record<string, string> = {
	quantity: "Quantité",
	pickup_at: "Heure de passage",
};

const chipClass =
	"rounded-full bg-ink/85 px-3 py-1 text-xs font-semibold backdrop-blur-sm";

/** The pickup times of the window, grouped by day in Lyon. */
function slotsByDay(slots: string[]): [day: string, slots: string[]][] {
	const days = new Map<string, string[]>();
	for (const slot of slots) {
		const day = localDate(slot);
		days.set(day, [...(days.get(day) ?? []), slot]);
	}
	return [...days];
}

export function ReserveLotPage({ lot }: { lot: Lot }) {
	const navigate = useNavigate();
	const router = useRouter();
	const [error, setError] = useState<ReactNode>(null);
	const schema = useMemo(() => reservationSchema(lot), [lot]);
	const days = useMemo(
		() => slotsByDay(pickupSlots(lot.pickup_start, lot.pickup_end)),
		[lot.pickup_start, lot.pickup_end],
	);
	const [day, setDay] = useState(days[0]?.[0] ?? "");
	const remaining = formatQuantity(lot.remaining_quantity, lot.unit);
	const partlyBooked = lot.remaining_quantity < lot.quantity;

	async function book(reservation: ReservationCreate) {
		setError(null);
		let id: number;
		try {
			({ id } = await createReservation(lot.id, reservation));
		} catch (failure) {
			if (failure instanceof SessionExpiredError) {
				toast.info(failure.message, { id: "session-expired" });
				await navigate({ to: "/login", search: { role: "association" } });
				return;
			}
			// Booked by another association meanwhile: show what is left now.
			if (failure instanceof ApiError && failure.status === 409) {
				void router.invalidate();
			}
			setError(
				submitErrorContent(failure, {
					fieldLabel: (field) => FIELD_LABELS[field] ?? field,
				}),
			);
			return;
		}
		toast.success(`Lot réservé : ${lot.title}.`);
		// The home page lists the upcoming collections: load it again with this one.
		void router.invalidate({
			filter: (match) => match.routeId === "/association/",
		});
		await navigate({
			to: "/association/reservations/$reservationId",
			params: { reservationId: id },
		});
	}

	const form = useForm({
		defaultValues: { quantity: "", pickup_at: "" },
		// Validate on submit first, then on every change so an error goes away as soon as it is fixed.
		validationLogic: revalidateLogic(),
		validators: { onDynamic: schema },
		onSubmit: ({ value }) => book(schema.parse(value)),
	});

	const daySlots = days.find(([date]) => date === day)?.[1] ?? [];

	return (
		// Centred in the page; the way back stays in the column, as a supplier name can be long.
		<div className="mx-auto w-full max-w-3xl">
			<BackLink
				to="/association/suppliers/$supplierId"
				params={{ supplierId: lot.supplier.id }}
			>
				{lot.supplier.name}
			</BackLink>

			<p className={`mt-6 ${eyebrowClass}`}>Réserver un lot</p>
			<h1 className={pageTitleClass}>{lot.title}</h1>

			<div className={cn(cardClass, "mt-6 overflow-hidden")}>
				<div className="relative">
					<LotImage lot={lot} className="h-24" />
					<div className="absolute top-3 left-3 flex flex-wrap gap-2">
						<p className={chipClass}>{LOT_CATEGORY_LABELS[lot.category]}</p>
						<p className={chipClass}>{STORAGE_LABELS[lot.storage]}</p>
					</div>
				</div>
				<div className="grid gap-2 p-5 text-sm">
					<p className="text-lg font-bold text-lime">
						{partlyBooked
							? `${remaining} disponibles sur ${formatAmount(lot.quantity)}`
							: `${remaining} disponibles`}
					</p>
					<p className="flex gap-2">
						<Clock className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
						<span>
							Collecte {formatPickupWindow(lot.pickup_start, lot.pickup_end)}
						</span>
					</p>
					<p className="flex gap-2">
						<CalendarClock
							className="mt-0.5 size-4 shrink-0"
							aria-hidden="true"
						/>
						<span>À consommer jusqu'au {formatDate(lot.use_by_date)}</span>
					</p>
				</div>
			</div>

			{days.length === 0 ? (
				<EmptyState title="Le créneau de collecte de ce lot est terminé.">
					Il ne peut plus être réservé.
				</EmptyState>
			) : (
				<form
					noValidate
					className="mt-8 flex flex-col gap-8"
					onSubmit={(e) => {
						e.preventDefault();
						void form.handleSubmit();
					}}
				>
					{lot.divisible ? (
						<div className="flex flex-col gap-3">
							<form.Field name="quantity">
								{(field) => (
									<BoundTextField
										field={field}
										idPrefix="reservation"
										label="Quantité"
										inputMode="decimal"
										autoComplete="off"
										placeholder={formatAmount(lot.remaining_quantity)}
									/>
								)}
							</form.Field>
							<button
								type="button"
								onClick={() =>
									form.setFieldValue(
										"quantity",
										formatAmount(lot.remaining_quantity),
									)
								}
								className="inline-flex h-11 items-center self-start rounded-full border border-cream/15 px-4 text-sm font-semibold transition-colors hover:bg-cream/10"
							>
								Tout prendre ({remaining})
							</button>
						</div>
					) : (
						<div>
							<p className="text-lg font-semibold">
								Lot entier&nbsp;: {formatQuantity(lot.quantity, lot.unit)}
							</p>
							<p className="mt-1 text-sm text-cream/70">
								Ce lot se réserve en entier, par une seule association.
							</p>
						</div>
					)}

					<div className="flex flex-col gap-5">
						{days.length > 1 && (
							<PillRadioGroup
								name="reservation-day"
								legend="Jour de passage"
								options={days.map(([date]) => ({
									value: date,
									label: formatDate(date),
								}))}
								value={day}
								onChange={(date) => {
									setDay(date);
									form.setFieldValue("pickup_at", "");
								}}
							/>
						)}
						<form.Field name="pickup_at">
							{(field) => (
								<PillRadioGroup
									name="reservation-pickup_at"
									legend="Heure de passage"
									options={daySlots.map((slot) => ({
										value: slot,
										label: formatTime(slot),
									}))}
									value={field.state.value}
									onChange={(slot) => field.handleChange(slot)}
									onBlur={field.handleBlur}
									error={firstError(field)}
								/>
							)}
						</form.Field>
					</div>

					{/* The error sits next to the submit button, where the user is looking. */}
					<div className="flex flex-col gap-3">
						{error && <FormAlert>{error}</FormAlert>}
						<form.Subscribe selector={(state) => state.isSubmitting}>
							{(isSubmitting) => (
								<SubmitButton
									pending={isSubmitting}
									pendingLabel="Réservation…"
									className="sm:w-auto sm:min-w-72 sm:self-end"
								>
									Réserver
								</SubmitButton>
							)}
						</form.Subscribe>
					</div>
				</form>
			)}
		</div>
	);
}
