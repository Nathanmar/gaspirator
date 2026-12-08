import { Link } from "@tanstack/react-router";
import { ArrowRight, ArrowUpRight, MapPin, Package, Split } from "lucide-react";
import { useMemo } from "react";

import type {
	LngLat,
	MapPin as Pin,
} from "@/components/landing/map/create-reserve-map";
import {
	mapRowClass,
	ReserveMapCard,
} from "@/components/landing/map/reserve-map-card";
import type { GeoPoint } from "@/features/auth/auth-api";
import { LotCard, lotBadgeClass } from "@/features/lots/lot-card";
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
	formatAddress,
	formatAmount,
	formatDate,
	formatDistance,
	formatQuantity,
	formatSoon,
	formatTime,
	formatUseBy,
} from "@/lib/format";
import { directionsUrl, distanceKm } from "@/lib/geo";
import { ALLERGEN_LABELS, SUPPLIER_TYPE_LABELS } from "@/lib/labels";
import { daysFromToday, localDate } from "@/lib/local-time";
import { cn } from "@/lib/utils";

import type { SupplierProfile } from "./association-api";

const isOpenNow = (lot: Lot, now: number) =>
	Date.parse(lot.pickup_start) <= now && now < Date.parse(lot.pickup_end);

const bySoonestPickup = (a: Lot, b: Lot) =>
	Date.parse(a.pickup_start) - Date.parse(b.pickup_start);

/** "en ce moment, jusqu'à 12:00" while a window is open, else when the next one opens. */
function nextPickup(lots: Lot[], now: number): string {
	const open = lots
		.filter((lot) => isOpenNow(lot, now))
		.sort((a, b) => Date.parse(a.pickup_end) - Date.parse(b.pickup_end))[0];
	if (!open) return formatSoon(lots[0].pickup_start);
	const end =
		daysFromToday(localDate(open.pickup_end)) === 0
			? formatTime(open.pickup_end)
			: formatSoon(open.pickup_end);
	return `en ce moment, jusqu'à ${end}`;
}

function pickupBadge(lot: Lot, now: number): string | null {
	if (isOpenNow(lot, now)) return "En ce moment";
	const days = daysFromToday(localDate(lot.pickup_start));
	if (days === 0) return "Aujourd'hui";
	if (days === 1) return "Demain";
	return null;
}

function useByText(date: string): string {
	const days = daysFromToday(date);
	if (days <= 0) return "À consommer aujourd'hui";
	if (days === 1) return "À consommer au plus tard demain";
	return `À consommer jusqu'au ${formatDate(date)}`;
}

const MIN_MAP_RADIUS_KM = 0.5;

// The map shows a single place: nothing to select.
const ignoreSelection = () => undefined;

export function SupplierPage({
	supplier,
	lots,
	from,
}: {
	supplier: SupplierProfile;
	lots: Lot[];
	// Where the association is: the map starts there, and the distance is measured from it.
	from: GeoPoint;
}) {
	const now = Date.now();
	const soonestFirst = [...lots].sort(bySoonestPickup);
	const km = distanceKm(from, supplier.location);
	const distance = formatDistance(km);

	// Stable references: the map is recreated when they change.
	const origin = useMemo<LngLat>(
		() => [from.longitude, from.latitude],
		[from.longitude, from.latitude],
	);
	const pins = useMemo<Pin[]>(
		() => [
			{
				id: supplier.id,
				label: supplier.name,
				ariaLabel: `${supplier.name}, ${distance}`,
				lngLat: [supplier.location.longitude, supplier.location.latitude],
			},
		],
		[
			supplier.id,
			supplier.name,
			supplier.location.longitude,
			supplier.location.latitude,
			distance,
		],
	);

	return (
		// data-fit-screen: on large screens, this page holds the left half of the screen and the map
		// the right half, as on the home page; the map morphs from one page to the other.
		<div data-fit-screen className="flex flex-col lg:min-h-0 lg:flex-1">
			<div className="lg:-mr-4 lg:min-h-0 lg:flex-1 lg:overflow-y-auto lg:pr-4">
				<BackLink to="/association">Fournisseurs autour de vous</BackLink>

				<header className="mt-5">
					<p className={eyebrowClass}>
						{SUPPLIER_TYPE_LABELS[supplier.supplier_type]}
					</p>
					<h1 className={pageTitleClass}>{supplier.name}</h1>
					<p className="mt-4 flex items-start gap-2 text-base leading-snug text-cream/70 md:text-lg">
						<MapPin className="mt-1 size-4 shrink-0" aria-hidden="true" />
						<span>{formatAddress(supplier.address)}</span>
					</p>
					<div className="mt-4">
						<PhoneLink phone={supplier.contact_phone} />
					</div>
				</header>

				<div className="-mx-5 mt-6 h-80 [view-transition-name:suppliers-map] md:-mx-10 md:h-96 lg:fixed lg:inset-y-0 lg:right-0 lg:m-0 lg:h-auto lg:w-1/2">
					<ReserveMapCard
						origin={origin}
						pins={pins}
						// The association in the middle, the supplier well inside with room for its label.
						radiusKm={Math.max(MIN_MAP_RADIUS_KM, km * 1.6)}
						selectedId={supplier.id}
						onSelect={ignoreSelection}
						label="Plan d'accès"
						className="rounded-none border-0"
					>
						<div className={cn(mapRowClass, "lg:inset-x-8 lg:bottom-8")}>
							<p className="pl-1">
								<span className="text-lg font-bold">{distance}</span>{" "}
								<span className="text-sm text-cream/70">à vol d'oiseau</span>
							</p>
							<a
								href={directionsUrl(supplier.location)}
								target="_blank"
								rel="noopener noreferrer"
								className="inline-flex h-10 items-center gap-2 rounded-lg bg-lime px-4 text-sm font-semibold text-ink"
							>
								<ArrowUpRight className="size-4" aria-hidden="true" />
								Itinéraire
							</a>
						</div>
					</ReserveMapCard>
				</div>

				{soonestFirst.length > 0 && (
					<dl
						className={cn(
							cardClass,
							"mt-6 grid divide-y divide-cream/10 sm:grid-cols-3 sm:divide-x sm:divide-y-0",
						)}
					>
						<Fact label="Lots" value={soonestFirst.length} />
						<Fact
							label="Prochaine collecte"
							value={nextPickup(soonestFirst, now)}
						/>
						<Fact
							label="DLC la plus proche"
							value={formatUseBy(
								soonestFirst.map((lot) => lot.use_by_date).sort()[0],
							)}
						/>
					</dl>
				)}

				<section aria-labelledby="supplier-lots" className="mt-10 pb-4">
					<h2 id="supplier-lots" className={sectionTitleClass}>
						Lots disponibles
					</h2>
					{soonestFirst.length > 0 ? (
						<ul
							aria-labelledby="supplier-lots"
							className="mt-4 grid gap-4 md:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2"
						>
							{soonestFirst.map((lot) => (
								<AvailableLotCard
									key={lot.id}
									lot={lot}
									badge={pickupBadge(lot, now)}
								/>
							))}
						</ul>
					) : (
						<EmptyState title="Ce fournisseur n'a plus de lot disponible pour l'instant.">
							Revenez plus tard, ou cherchez un autre fournisseur autour de
							vous.
						</EmptyState>
					)}
				</section>
			</div>
		</div>
	);
}

function Fact({ label, value }: { label: string; value: string | number }) {
	return (
		<div className="flex items-baseline justify-between gap-3 px-4 py-3 sm:block sm:px-5 sm:py-4">
			<dt className="text-sm text-cream/65">{label}</dt>
			<dd className="text-right font-semibold leading-tight first-letter:uppercase sm:mt-1 sm:text-left sm:text-lg">
				{value}
			</dd>
		</div>
	);
}

function AvailableLotCard({ lot, badge }: { lot: Lot; badge: string | null }) {
	const remaining = lot.remaining_quantity;
	const partlyBooked = remaining < lot.quantity;

	return (
		<LotCard
			lot={lot}
			badge={
				badge && (
					<p
						className={cn(
							lotBadgeClass,
							badge === "Demain" ? "bg-ink" : "bg-lime text-ink",
						)}
					>
						{badge}
					</p>
				)
			}
			quantity={
				<p>
					<span className="font-semibold text-lime">
						{formatQuantity(remaining, lot.unit)}{" "}
						{remaining < 2 ? "disponible" : "disponibles"}
					</span>
					{partlyBooked && (
						<span className="text-cream/70">
							{" "}
							sur {formatAmount(lot.quantity)}
						</span>
					)}
				</p>
			}
			useBy={useByText(lot.use_by_date)}
		>
			<div className="flex flex-col gap-3">
				<p className="inline-flex items-center gap-2 text-sm text-cream/70">
					{lot.divisible ? (
						<>
							<Split className="size-4 shrink-0" aria-hidden="true" />
							Divisible
						</>
					) : (
						<>
							<Package className="size-4 shrink-0" aria-hidden="true" />À
							prendre en entier
						</>
					)}
				</p>
				{lot.allergens.length > 0 ? (
					<ul aria-label="Allergènes" className="flex flex-wrap gap-1.5">
						{lot.allergens.map((allergen) => (
							<li
								key={allergen}
								className="rounded-full bg-tomato/10 px-2.5 py-0.5 text-xs font-semibold text-tomato"
							>
								{ALLERGEN_LABELS[allergen]}
							</li>
						))}
					</ul>
				) : (
					<p className="text-xs text-cream/60">Aucun allergène déclaré</p>
				)}
				<Link
					to="/association/lots/$lotId"
					params={{ lotId: lot.id }}
					viewTransition
					className="mt-1 inline-flex h-11 items-center justify-center gap-2 rounded-full bg-lime px-5 text-sm font-semibold text-ink"
				>
					Réserver
					<ArrowRight className="size-4" aria-hidden="true" />
				</Link>
			</div>
		</LotCard>
	);
}
