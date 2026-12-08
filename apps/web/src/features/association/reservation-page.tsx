import { ArrowUpRight, CircleCheck, Clock, MapPin } from "lucide-react";

import {
	BackLink,
	cardClass,
	eyebrowClass,
	labelClass,
	PhoneLink,
	pageTitleClass,
	pillLinkClass,
} from "@/features/space/space-ui";
import {
	formatAddress,
	formatDate,
	formatDateTime,
	formatPickupCode,
	formatPickupWindow,
	formatQuantity,
} from "@/lib/format";
import { directionsUrl } from "@/lib/geo";
import { STORAGE_LABELS } from "@/lib/labels";
import { cn } from "@/lib/utils";

import type { Reservation } from "./association-api";

export function ReservationPage({ reservation }: { reservation: Reservation }) {
	const { lot, quantity, pickup_at, pickup_code, collected_at } = reservation;
	const isBooked = reservation.status === "booked";

	return (
		// Large screens: the way back sits at the left edge of the page, the collection in the middle.
		<div className="relative flex flex-1 flex-col gap-2">
			<div className="lg:absolute lg:top-0 lg:left-0">
				<BackLink to="/association">Mes collectes</BackLink>
			</div>

			<div className="mx-auto flex w-full max-w-3xl flex-col gap-8">
				<div>
					<p className={eyebrowClass}>
						{isBooked ? "Collecte à venir" : "Collecte terminée"}
					</p>
					<h1 className={pageTitleClass}>{lot.title}</h1>
					<p className="mt-1 text-cream/70">
						{formatQuantity(quantity, lot.unit)} · {STORAGE_LABELS[lot.storage]}{" "}
						· À consommer jusqu'au {formatDate(lot.use_by_date)}
					</p>
				</div>

				{/* One ticket: the code to show on top, when and where to go below. */}
				<article
					aria-label="Passage"
					className={cn(cardClass, "overflow-hidden")}
				>
					{isBooked && pickup_code && (
						<div className="bg-cream px-6 py-8 text-center text-ink">
							<p className="text-xs font-semibold tracking-[0.14em] uppercase opacity-70">
								Code de collecte
							</p>
							<p className="mt-2 text-5xl font-bold tracking-[0.1em] tabular-nums md:text-6xl">
								{formatPickupCode(pickup_code)}
							</p>
							<p className="mt-3 text-sm opacity-70">
								Montrez ce code au fournisseur quand vous récupérez le lot.
							</p>
						</div>
					)}

					{!isBooked && collected_at && (
						<p className="flex items-center gap-2 border-b border-cream/10 px-6 py-5 font-semibold text-lime">
							<CircleCheck className="size-5" aria-hidden="true" />
							Collectée le {formatDateTime(collected_at)}
						</p>
					)}

					<dl className="grid divide-y divide-cream/10 sm:grid-cols-2 sm:divide-x sm:divide-y-0">
						<div className="p-6">
							<dt className={`flex items-center gap-2 ${labelClass}`}>
								<Clock className="size-4" aria-hidden="true" />
								Passage prévu
							</dt>
							<dd className="mt-2">
								<p className="text-lg font-semibold">
									{formatDateTime(pickup_at)}
								</p>
								<p className="text-sm text-cream/70">
									Créneau du fournisseur&nbsp;:{" "}
									{formatPickupWindow(lot.pickup_start, lot.pickup_end)}
								</p>
							</dd>
						</div>
						<div className="p-6">
							<dt className={`flex items-center gap-2 ${labelClass}`}>
								<MapPin className="size-4" aria-hidden="true" />
								Chez
							</dt>
							<dd className="mt-2">
								<p className="text-lg font-semibold">{lot.supplier.name}</p>
								<p className="text-sm text-cream/70">
									{formatAddress(lot.supplier.address)}
								</p>
								<div className="mt-4 flex flex-wrap gap-3">
									{isBooked && (
										<a
											href={directionsUrl(lot.supplier.location)}
											target="_blank"
											rel="noopener noreferrer"
											className={pillLinkClass}
										>
											<ArrowUpRight className="size-4" aria-hidden="true" />
											Itinéraire
										</a>
									)}
									<PhoneLink phone={lot.supplier.contact_phone} />
								</div>
							</dd>
						</div>
					</dl>
				</article>
			</div>
		</div>
	);
}
