import { Link } from "@tanstack/react-router";
import { CalendarClock, Clock } from "lucide-react";

import { ArrowBadge, primaryButtonClass } from "@/components/form-controls";
import { LotImage } from "@/features/lots/lot-image";
import type { Lot, LotStatus } from "@/features/lots/lots-api";
import {
	EmptyState,
	eyebrowClass,
	pageTitleClass,
	sectionTitleClass,
} from "@/features/space/space-ui";
import { formatDate, formatPickupWindow, formatQuantity } from "@/lib/format";
import { LOT_STATUS_LABELS, STORAGE_LABELS } from "@/lib/labels";
import { cn } from "@/lib/utils";

import type { SupplierHomeData } from "./supplier-loader";

const STATUS_TONES: Record<LotStatus, string> = {
	available: "bg-lime text-ink",
	reserved: "bg-cream text-ink",
	collected: "bg-ink/85 text-cream backdrop-blur-sm",
	expired: "bg-tomato text-ink",
};

const chipClass = "absolute top-3 rounded-full px-3 py-1 text-xs font-semibold";

export function SupplierHome({ data }: { data: SupplierHomeData }) {
	const { firstname, supplier, lots } = data;

	return (
		<div className="flex max-w-4xl flex-col gap-10">
			<div>
				<p className={eyebrowClass}>Espace fournisseur</p>
				<h1 className={pageTitleClass}>Bonjour {firstname}</h1>
				<p className="mt-3 text-base leading-snug text-cream/70 md:text-lg">
					{supplier.name} · {supplier.address.city}
				</p>
				<Link
					to="/supplier/lots/new"
					viewTransition
					className={cn(primaryButtonClass, "mt-6 sm:w-auto sm:min-w-72")}
				>
					Publier un lot
					<ArrowBadge />
				</Link>
			</div>

			<section aria-labelledby="lots-title">
				<h2 id="lots-title" className={sectionTitleClass}>
					Mes lots
				</h2>

				{lots.length > 0 ? (
					<ul
						aria-labelledby="lots-title"
						className="mt-4 grid gap-4 md:grid-cols-2"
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
		</div>
	);
}

function LotCard({ lot }: { lot: Lot }) {
	const partlyBooked =
		lot.status === "available" && lot.remaining_quantity < lot.quantity;

	return (
		<li className="glass overflow-hidden rounded-[28px]">
			<div className="relative">
				<LotImage lot={lot} className="h-24" />
				<p className={cn(chipClass, "left-3 bg-ink/85 backdrop-blur-sm")}>
					{STORAGE_LABELS[lot.storage]}
				</p>
				<p className={cn(chipClass, "right-3", STATUS_TONES[lot.status])}>
					{LOT_STATUS_LABELS[lot.status]}
				</p>
			</div>

			<div className="p-5">
				<h3 className="text-xl leading-tight font-bold tracking-[-0.02em] wrap-anywhere">
					{lot.title}
				</h3>
				<p className="mt-1 text-cream/70">
					{formatQuantity(lot.quantity, lot.unit)}
					{partlyBooked &&
						` · reste ${formatQuantity(lot.remaining_quantity, lot.unit)}`}
				</p>

				<div className="mt-4 grid gap-2 text-sm">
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
		</li>
	);
}
