import { Link } from "@tanstack/react-router";
import { CalendarClock, Clock } from "lucide-react";

import { ArrowBadge, primaryButtonClass } from "@/components/form-controls";
import type { Lot, LotStatus } from "@/features/lots/lots-api";
import {
	cardClass,
	EmptyState,
	eyebrowClass,
	pageTitleClass,
} from "@/features/space/space-ui";
import { formatDate, formatPickupWindow, formatQuantity } from "@/lib/format";
import { LOT_STATUS_LABELS, STORAGE_LABELS } from "@/lib/labels";
import { cn } from "@/lib/utils";

import type { SupplierHomeData } from "./supplier-loader";

const STATUS_DOTS: Record<LotStatus, string> = {
	available: "bg-lime",
	reserved: "bg-cream",
	collected: "bg-cream/30",
	expired: "bg-tomato",
};

export function SupplierHome({ data }: { data: SupplierHomeData }) {
	const { supplier, lots } = data;
	const count = (...statuses: LotStatus[]) =>
		lots.filter((lot) => statuses.includes(lot.status)).length;
	const stats = [
		["Disponibles", count("available")],
		["Réservés", count("reserved")],
		["Terminés", count("collected", "expired")],
	] as const;

	return (
		<section
			aria-labelledby="lots-title"
			className="flex flex-col gap-10 lg:gap-12"
		>
			{/* Title, key figures and action share one row, so the band is never empty. */}
			<div className="flex flex-col gap-6 lg:grid lg:grid-cols-[1fr_auto_1fr] lg:items-end lg:gap-10">
				<div className="min-w-0">
					<p className={eyebrowClass}>
						{supplier.name} · {supplier.address.city}
					</p>
					<h1 id="lots-title" className={pageTitleClass}>
						Mes lots
					</h1>
				</div>
				<dl className="flex divide-x divide-cream/10">
					{stats.map(([label, value]) => (
						<div key={label} className="px-6 first:pl-0 last:pr-0 lg:px-8">
							<dt className="text-sm text-cream/60">{label}</dt>
							<dd className="text-3xl font-bold tracking-[-0.03em] tabular-nums">
								{value}
							</dd>
						</div>
					))}
				</dl>
				<Link
					to="/supplier/lots/new"
					viewTransition
					className={cn(
						primaryButtonClass,
						"shrink-0 sm:w-auto sm:gap-8 lg:justify-self-end",
					)}
				>
					Publier un lot
					<ArrowBadge />
				</Link>
			</div>

			{lots.length > 0 ? (
				<ul
					aria-labelledby="lots-title"
					className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4"
				>
					{lots.map((lot) => (
						<LotCard key={lot.id} lot={lot} />
					))}
				</ul>
			) : (
				<EmptyState title="Aucun lot publié pour l'instant.">
					<Link to="/supplier/lots/new" viewTransition>
						Publier votre premier lot
					</Link>
				</EmptyState>
			)}
		</section>
	);
}

function LotCard({ lot }: { lot: Lot }) {
	const partlyBooked =
		lot.status === "available" && lot.remaining_quantity < lot.quantity;

	return (
		<li className={cn(cardClass, "flex flex-col gap-4 p-5")}>
			<div className="flex items-center justify-between gap-3 text-sm">
				<p className="flex items-center gap-2 font-semibold">
					<span
						aria-hidden="true"
						className={cn("size-2 rounded-full", STATUS_DOTS[lot.status])}
					/>
					{LOT_STATUS_LABELS[lot.status]}
				</p>
				<p className="text-cream/70">{STORAGE_LABELS[lot.storage]}</p>
			</div>

			<div>
				<h3 className="text-xl leading-tight font-semibold tracking-[-0.02em] wrap-anywhere">
					{lot.title}
				</h3>
				<p className="mt-1 text-cream/70 tabular-nums">
					{formatQuantity(lot.quantity, lot.unit)}
					{partlyBooked &&
						` · reste ${formatQuantity(lot.remaining_quantity, lot.unit)}`}
				</p>
			</div>

			<div className="mt-auto grid gap-2 border-t border-cream/10 pt-4 text-sm tabular-nums">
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
		</li>
	);
}
