import { CalendarClock, CircleCheck, Clock, PackageCheck } from "lucide-react";
import { type ReactNode, useState } from "react";

import type { Reservation } from "@/features/association/association-api";
import type { Lot } from "@/features/lots/lots-api";
import {
	BackLink,
	cardClass,
	EmptyState,
	eyebrowClass,
	PhoneLink,
	pageTitleClass,
	sectionTitleClass,
} from "@/features/space/space-ui";
import {
	formatAmount,
	formatDate,
	formatDateTime,
	formatPickupWindow,
	formatQuantity,
	formatTime,
} from "@/lib/format";
import {
	LOT_CATEGORY_LABELS,
	LOT_STATUS_LABELS,
	STORAGE_LABELS,
} from "@/lib/labels";
import { localDate } from "@/lib/local-time";
import { cn } from "@/lib/utils";

import { ConfirmPickupForm } from "./confirm-pickup-form";

const byPickupTime = (a: Reservation, b: Reservation) =>
	Date.parse(a.pickup_at) - Date.parse(b.pickup_at);

/** A lot of the supplier and who booked it: the page where pickups are confirmed (US-05). */
export function SupplierLotPage({
	lot,
	reservations,
}: {
	lot: Lot;
	reservations: Reservation[];
}) {
	// One code entry open at a time, the one of the association at the counter.
	const [confirming, setConfirming] = useState<number | null>(null);
	const sorted = [...reservations].sort(byPickupTime);
	const toHandOver = sorted.filter(({ status }) => status === "booked");
	const handedOver = sorted.filter(({ status }) => status === "collected");

	// The window is shown above: within a single day, the time is enough.
	const oneDay = localDate(lot.pickup_start) === localDate(lot.pickup_end);
	const pickupTime = (iso: string) =>
		oneDay ? `à ${formatTime(iso)}` : `le ${formatDateTime(iso)}`;

	return (
		<div className="mx-auto flex w-full max-w-3xl flex-col gap-2">
			<BackLink to="/supplier">Mes lots</BackLink>

			<div className="flex flex-col gap-10">
				<div>
					<p className={eyebrowClass}>{LOT_STATUS_LABELS[lot.status]}</p>
					<h1 className={pageTitleClass}>{lot.title}</h1>
					<p className="mt-1 text-cream/70">
						{LOT_CATEGORY_LABELS[lot.category]} · {STORAGE_LABELS[lot.storage]}
					</p>
					<div className="mt-4 grid gap-2 text-sm tabular-nums">
						<p className="flex gap-2">
							<Clock
								className="mt-0.5 size-4 shrink-0 text-cream/70"
								aria-hidden="true"
							/>
							<span>
								Collecte {formatPickupWindow(lot.pickup_start, lot.pickup_end)}
							</span>
						</p>
						<p className="flex gap-2">
							<CalendarClock
								className="mt-0.5 size-4 shrink-0 text-cream/70"
								aria-hidden="true"
							/>
							<span>À consommer jusqu'au {formatDate(lot.use_by_date)}</span>
						</p>
					</div>
				</div>

				<dl className="flex divide-x divide-cream/10">
					<KeyFigure label="Réservé">
						{formatAmount(lot.quantity - lot.remaining_quantity)}{" "}
						<span className="block text-sm font-normal tracking-normal text-cream/60">
							sur {formatQuantity(lot.quantity, lot.unit)}
						</span>
					</KeyFigure>
					<KeyFigure label="À remettre">{toHandOver.length}</KeyFigure>
					<KeyFigure label="Remis">{handedOver.length}</KeyFigure>
				</dl>

				{reservations.length === 0 &&
					(lot.status === "expired" ? (
						<EmptyState title="Ce lot n'a pas été réservé à temps." />
					) : (
						<EmptyState title="Aucune réservation pour l'instant.">
							Les associations proches peuvent le réserver jusqu'à la fin du
							créneau.
						</EmptyState>
					))}

				{toHandOver.length > 0 && (
					<section aria-labelledby="to-hand-over-title">
						<h2 id="to-hand-over-title" className={sectionTitleClass}>
							À remettre
						</h2>
						<p className="mt-1 text-sm text-cream/70">
							Quand l'association arrive, saisissez le code de collecte qu'elle
							vous montre.
						</p>
						<ul
							aria-labelledby="to-hand-over-title"
							className="mt-4 grid gap-3"
						>
							{toHandOver.map((reservation) => (
								<BookingCard
									key={reservation.id}
									reservation={reservation}
									pickupTime={pickupTime(reservation.pickup_at)}
									open={confirming === reservation.id}
									onOpen={() => setConfirming(reservation.id)}
									onCancel={() => setConfirming(null)}
								/>
							))}
						</ul>
					</section>
				)}

				{handedOver.length > 0 && (
					<section aria-labelledby="handed-over-title">
						<h2 id="handed-over-title" className={sectionTitleClass}>
							Remis
						</h2>
						<ul aria-labelledby="handed-over-title" className="mt-4 grid gap-3">
							{handedOver.map((reservation) => (
								<HandedOverCard
									key={reservation.id}
									reservation={reservation}
								/>
							))}
						</ul>
					</section>
				)}
			</div>
		</div>
	);
}

function KeyFigure({
	label,
	children,
}: {
	label: string;
	children: ReactNode;
}) {
	return (
		<div className="px-6 first:pl-0 last:pr-0 lg:px-8">
			<dt className="text-sm text-cream/60">{label}</dt>
			<dd className="text-3xl font-bold tracking-[-0.03em] tabular-nums">
				{children}
			</dd>
		</div>
	);
}

function BookingCard({
	reservation,
	pickupTime,
	open,
	onOpen,
	onCancel,
}: {
	reservation: Reservation;
	pickupTime: string;
	open: boolean;
	onOpen: () => void;
	onCancel: () => void;
}) {
	const { association, lot, quantity } = reservation;

	return (
		<li className={cn(cardClass, "flex flex-col gap-4 p-5")}>
			<div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-3">
				<div className="min-w-0">
					<p className="text-lg leading-tight font-semibold tracking-[-0.02em] wrap-anywhere">
						{association.name}
					</p>
					<p className="mt-1 text-sm text-cream/70 tabular-nums">
						{formatQuantity(quantity, lot.unit)} · passage prévu {pickupTime}
					</p>
				</div>
				<PhoneLink phone={association.contact_phone} />
			</div>

			{open ? (
				<ConfirmPickupForm reservation={reservation} onCancel={onCancel} />
			) : (
				<button
					type="button"
					onClick={onOpen}
					className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-lime px-5 text-sm font-semibold text-ink sm:self-start"
				>
					<PackageCheck className="size-4" aria-hidden="true" />
					Confirmer la remise
				</button>
			)}
		</li>
	);
}

function HandedOverCard({ reservation }: { reservation: Reservation }) {
	const { association, lot, quantity, collected_at } = reservation;

	return (
		<li className={cn(cardClass, "flex items-start gap-3 p-5")}>
			<CircleCheck
				className="mt-0.5 size-5 shrink-0 text-lime"
				aria-hidden="true"
			/>
			<div className="min-w-0">
				<p className="font-semibold wrap-anywhere">{association.name}</p>
				<p className="mt-1 text-sm text-cream/70 tabular-nums">
					{formatQuantity(quantity, lot.unit)}
					{collected_at && ` · remis le ${formatDateTime(collected_at)}`}
				</p>
			</div>
		</li>
	);
}
