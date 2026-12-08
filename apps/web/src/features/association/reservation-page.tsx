import { ArrowUpRight, CircleCheck, Clock, MapPin } from "lucide-react";

import {
	BackLink,
	eyebrowClass,
	labelClass,
	PhoneLink,
	pageTitleClass,
	pillLinkClass,
	sidePanelClass,
	splitClass,
	splitMainClass,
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
		<div className="flex flex-1 flex-col">
			<div className={splitClass}>
				<div className={cn(splitMainClass, "flex flex-col gap-8")}>
					<div>
						<BackLink to="/association">Mes collectes</BackLink>
						<p className={`mt-4 ${eyebrowClass}`}>
							{isBooked ? "Collecte à venir" : "Collecte terminée"}
						</p>
						<h1 className={pageTitleClass}>{lot.title}</h1>
						<p className="mt-1 text-cream/70">
							{formatQuantity(quantity, lot.unit)} ·{" "}
							{STORAGE_LABELS[lot.storage]} · À consommer jusqu'au{" "}
							{formatDate(lot.use_by_date)}
						</p>
					</div>

					<div>
						{isBooked && pickup_code && (
							<div className="rounded-xl bg-cream px-6 py-8 text-center text-ink">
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
							<p className="inline-flex items-center gap-2 font-semibold text-lime">
								<CircleCheck className="size-5" aria-hidden="true" />
								Collectée le {formatDateTime(collected_at)}
							</p>
						)}
					</div>
				</div>

				<aside aria-label="Passage" className={sidePanelClass}>
					<dl className="grid gap-6 lg:sticky lg:top-8">
						<div>
							<dt className={`flex items-center gap-2 ${labelClass}`}>
								<Clock className="size-4" aria-hidden="true" />
								Passage prévu
							</dt>
							<dd className="mt-1">
								<p className="text-lg font-semibold">
									{formatDateTime(pickup_at)}
								</p>
								<p className="text-sm text-cream/70">
									Créneau du fournisseur&nbsp;:{" "}
									{formatPickupWindow(lot.pickup_start, lot.pickup_end)}
								</p>
							</dd>
						</div>
						<div>
							<dt className={`flex items-center gap-2 ${labelClass}`}>
								<MapPin className="size-4" aria-hidden="true" />
								Chez
							</dt>
							<dd className="mt-1">
								<p className="text-lg font-semibold">{lot.supplier.name}</p>
								<p className="text-cream/70">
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
				</aside>
			</div>
		</div>
	);
}
