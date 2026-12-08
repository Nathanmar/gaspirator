import { ArrowUpRight, CalendarClock, Clock, MapPin } from "lucide-react";

import type { GeoPoint } from "@/features/auth/auth-api";
import { LotImage } from "@/features/lots/lot-image";
import type { Lot } from "@/features/lots/lots-api";
import {
	BackLink,
	EmptyState,
	eyebrowClass,
	PhoneLink,
	pageTitleClass,
	pillLinkClass,
	sectionTitleClass,
} from "@/features/space/space-ui";
import {
	formatAddress,
	formatAmount,
	formatDate,
	formatDistance,
	formatPickupWindow,
	formatQuantity,
} from "@/lib/format";
import { directionsUrl, distanceKm } from "@/lib/geo";
import {
	ALLERGEN_LABELS,
	LOT_CATEGORY_LABELS,
	STORAGE_LABELS,
	SUPPLIER_TYPE_LABELS,
} from "@/lib/labels";

import type { SupplierProfile } from "./association-api";

const chipClass =
	"rounded-full bg-ink/85 px-3 py-1 text-xs font-semibold backdrop-blur-sm";

export function SupplierPage({
	supplier,
	lots,
	from,
}: {
	supplier: SupplierProfile;
	lots: Lot[];
	// Where the association is, to tell how far the supplier is.
	from: GeoPoint;
}) {
	return (
		<div className="max-w-3xl">
			<BackLink to="/association">Fournisseurs autour de vous</BackLink>

			<div className="mt-6">
				<p className={eyebrowClass}>
					{SUPPLIER_TYPE_LABELS[supplier.supplier_type]}
				</p>
				<h1 className={pageTitleClass}>{supplier.name}</h1>
				<p className="mt-4 flex items-start gap-2 text-base leading-snug text-cream/70 md:text-lg">
					<MapPin className="mt-1 size-4 shrink-0" aria-hidden="true" />
					<span>
						{formatAddress(supplier.address)} ·{" "}
						<span className="font-semibold text-cream">
							à {formatDistance(distanceKm(from, supplier.location))} de vous
						</span>
					</span>
				</p>
			</div>

			<div className="mt-5 flex flex-wrap gap-3">
				<a
					href={directionsUrl(supplier.location)}
					target="_blank"
					rel="noopener noreferrer"
					className={pillLinkClass}
				>
					<ArrowUpRight className="size-4" aria-hidden="true" />
					Itinéraire
				</a>
				<PhoneLink phone={supplier.contact_phone} />
			</div>

			<section aria-labelledby="supplier-lots" className="mt-10">
				<h2 id="supplier-lots" className={sectionTitleClass}>
					Lots disponibles
				</h2>
				{lots.length > 0 ? (
					<ul aria-labelledby="supplier-lots" className="mt-4 grid gap-4">
						{lots.map((lot) => (
							<LotCard key={lot.id} lot={lot} />
						))}
					</ul>
				) : (
					<EmptyState title="Ce fournisseur n'a plus de lot disponible pour l'instant.">
						Revenez plus tard, ou cherchez un autre fournisseur autour de vous.
					</EmptyState>
				)}
			</section>
		</div>
	);
}

function LotCard({ lot }: { lot: Lot }) {
	const remaining = lot.remaining_quantity;
	const partlyBooked = remaining < lot.quantity;

	return (
		<li className="glass overflow-hidden rounded-[28px]">
			<div className="relative">
				<LotImage lot={lot} className="h-28" />
				<div className="absolute top-3 left-3 flex flex-wrap gap-2">
					<p className={chipClass}>{LOT_CATEGORY_LABELS[lot.category]}</p>
					<p className={chipClass}>{STORAGE_LABELS[lot.storage]}</p>
				</div>
			</div>

			<div className="p-5">
				<h3 className="text-xl leading-tight font-bold tracking-[-0.02em] wrap-anywhere">
					{lot.title}
				</h3>
				<p className="mt-1 font-semibold text-lime">
					{formatQuantity(remaining, lot.unit)}{" "}
					{remaining < 2 ? "disponible" : "disponibles"}
					{partlyBooked && (
						<span className="font-normal text-cream/70">
							{" "}
							sur {formatAmount(lot.quantity)}
						</span>
					)}
				</p>
				{!lot.divisible && (
					<p className="mt-1 text-sm text-cream/70">
						À prendre en entier&nbsp;: une seule association le réserve.
					</p>
				)}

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

				<p className="mt-4 text-sm text-cream/70">
					{lot.allergens.length > 0 ? (
						<>
							Allergènes&nbsp;:{" "}
							{lot.allergens
								.map((allergen) => ALLERGEN_LABELS[allergen])
								.join(", ")}
						</>
					) : (
						"Aucun allergène déclaré"
					)}
				</p>
			</div>
		</li>
	);
}
