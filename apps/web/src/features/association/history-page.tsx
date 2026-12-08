import { CircleCheck } from "lucide-react";

import type { QuantityUnit } from "@/features/lots/lots-api";
import {
	BackLink,
	EmptyState,
	eyebrowClass,
	pageTitleClass,
	sectionTitleClass,
} from "@/features/space/space-ui";
import {
	formatDateTime,
	formatMonth,
	formatQuantity,
	pluralize,
} from "@/lib/format";
import { cn } from "@/lib/utils";

import type { Reservation } from "./association-api";

const UNITS: QuantityUnit[] = ["portions", "kg", "pieces"];

const collectedAt = (reservation: Reservation) =>
	reservation.collected_at ?? reservation.pickup_at;

const latestFirst = (a: Reservation, b: Reservation) =>
	Date.parse(collectedAt(b)) - Date.parse(collectedAt(a));

/** Reservations grouped by month of collection, in the order received. */
function byMonth(reservations: Reservation[]) {
	const months = new Map<string, Reservation[]>();
	for (const reservation of reservations) {
		const month = formatMonth(collectedAt(reservation));
		const items = months.get(month) ?? [];
		items.push(reservation);
		months.set(month, items);
	}
	return [...months];
}

export function HistoryPage({ reservations }: { reservations: Reservation[] }) {
	const collected = reservations
		.filter((reservation) => reservation.status === "collected")
		.sort(latestFirst);

	return (
		<div className="mx-auto w-full max-w-4xl">
			<BackLink to="/association">Mon espace</BackLink>

			<p className={`mt-4 ${eyebrowClass}`}>Espace association</p>
			<h1 className={pageTitleClass}>Historique des collectes</h1>

			{collected.length > 0 ? (
				<>
					<Summary collected={collected} />
					{byMonth(collected).map(([month, items]) => (
						<MonthSection key={month} month={month} reservations={items} />
					))}
				</>
			) : (
				<EmptyState title="Aucune collecte terminée pour l'instant." />
			)}
		</div>
	);
}

function Summary({ collected }: { collected: Reservation[] }) {
	const totals = UNITS.map((unit) => ({
		unit,
		amount: collected
			.filter((reservation) => reservation.lot.unit === unit)
			.reduce((sum, reservation) => sum + reservation.quantity, 0),
	})).filter(({ amount }) => amount > 0);

	const tiles = [
		pluralize(collected.length, "collecte", "collectes"),
		...totals.map(({ unit, amount }) => formatQuantity(amount, unit)),
	];

	return (
		<section
			aria-label="Bilan"
			className="mt-6 flex flex-wrap gap-x-10 gap-y-2 border-y border-cream/10 py-5"
		>
			{tiles.map((tile, index) => (
				<p
					key={tile}
					className={cn(
						"text-2xl leading-tight font-bold tracking-[-0.02em] tabular-nums",
						index === 0 && "text-lime",
					)}
				>
					{tile}
				</p>
			))}
		</section>
	);
}

function MonthSection({
	month,
	reservations,
}: {
	month: string;
	reservations: Reservation[];
}) {
	const id = `month-${month.replace(/\s/g, "-")}`;

	return (
		<section aria-labelledby={id} className="mt-8">
			<h2 id={id} className={sectionTitleClass}>
				{month}
			</h2>
			<ul
				aria-labelledby={id}
				className="mt-2 divide-y divide-cream/10 border-t border-cream/10"
			>
				{reservations.map((reservation) => (
					<li
						key={reservation.id}
						className="grid gap-1 py-4 md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,2fr)_auto] md:items-center md:gap-6"
					>
						<p className="font-semibold wrap-anywhere">
							{reservation.lot.title}
						</p>
						<p className="text-sm text-cream/70 tabular-nums">
							{formatQuantity(reservation.quantity, reservation.lot.unit)}
						</p>
						<p className="text-sm text-cream/70">
							{reservation.lot.supplier.name}
						</p>
						<p className="flex items-center gap-1.5 text-sm font-semibold text-lime tabular-nums">
							<CircleCheck className="size-4" aria-hidden="true" />
							{formatDateTime(collectedAt(reservation))}
						</p>
					</li>
				))}
			</ul>
		</section>
	);
}
