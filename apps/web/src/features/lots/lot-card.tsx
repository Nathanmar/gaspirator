import { CalendarClock, Clock } from "lucide-react";
import type { ReactNode } from "react";

import { cardClass } from "@/features/space/space-ui";
import { formatPickupWindow } from "@/lib/format";
import { LOT_CATEGORY_LABELS, STORAGE_LABELS } from "@/lib/labels";
import { cn } from "@/lib/utils";

import { LotImage } from "./lot-image";
import type { Lot } from "./lots-api";

/** Small label on the picture of a lot, e.g. its status or when it can be collected. */
export const lotBadgeClass =
	"inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold";

/**
 * Card of a lot, the same in every space: picture, title, quantity, pickup and use-by date. Each
 * space fills in what differs: the badge on the picture, the quantity line and extra details.
 */
export function LotCard({
	lot,
	badge,
	quantity,
	useBy,
	children,
}: {
	lot: Lot;
	badge?: ReactNode;
	quantity: ReactNode;
	useBy: string;
	// Details below the dates, such as the allergens.
	children?: ReactNode;
}) {
	return (
		<li className={cn(cardClass, "flex flex-col overflow-hidden")}>
			<div className="relative">
				<LotImage lot={lot} className="h-28" />
				{badge && <div className="absolute top-3 left-3">{badge}</div>}
			</div>

			<div className="flex flex-1 flex-col gap-4 p-5">
				<div>
					<p className="text-sm text-cream/70">
						{LOT_CATEGORY_LABELS[lot.category]} · {STORAGE_LABELS[lot.storage]}
					</p>
					<h3 className="mt-1 text-xl leading-tight font-semibold tracking-[-0.02em] wrap-anywhere">
						{lot.title}
					</h3>
					<div className="mt-1 tabular-nums">{quantity}</div>
				</div>

				<div className="grid gap-2 border-t border-cream/10 pt-4 text-sm tabular-nums">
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
						<span>{useBy}</span>
					</p>
				</div>

				{children && <div className="mt-auto">{children}</div>}
			</div>
		</li>
	);
}
