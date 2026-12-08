import { z } from "zod";

import type { Lot } from "@/features/lots/lots-api";
import { quantityField } from "@/features/lots/quantity-field";
import { formatQuantity } from "@/lib/format";

import type { ReservationCreate } from "./association-api";

/** Values of the booking form: the quantity as typed, and the chosen pickup time (ISO, UTC). */
export type ReservationFormValues = { quantity: string; pickup_at: string };

const pickupAt = z.string().min(1, "Choisissez une heure de passage.");

/** Validation of the booking form of a lot. Its output is the body of `POST /lots/{id}/reservations`. */
export function reservationSchema(
	lot: Lot,
): z.ZodType<ReservationCreate, ReservationFormValues> {
	if (!lot.divisible) {
		// An indivisible lot is booked whole: no quantity is sent.
		return z
			.object({ quantity: z.string(), pickup_at: pickupAt })
			.transform(({ pickup_at }) => ({ pickup_at }));
	}
	return z.object({
		quantity: quantityField.refine(
			(amount) => amount <= lot.remaining_quantity,
			`Il ne reste que ${formatQuantity(lot.remaining_quantity, lot.unit)}.`,
		),
		pickup_at: pickupAt,
	});
}
