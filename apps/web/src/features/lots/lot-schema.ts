import { z } from "zod";

import { localDateTimeToIso, localToday } from "@/lib/local-time";

import {
	ALLERGENS,
	type Allergen,
	LOT_CATEGORIES,
	type LotCategory,
	type LotCreate,
	QUANTITY_UNITS,
	type QuantityUnit,
	STORAGES,
	type Storage,
} from "./lots-api";
import { quantityField } from "./quantity-field";

/**
 * Values of the publish form, before validation. Choices start empty ("") so the supplier has to
 * pick them. Dates and times are the values of the inputs, in Lyon time: `YYYY-MM-DD` and
 * `YYYY-MM-DDTHH:mm`.
 */
export type LotFormValues = {
	title: string;
	category: LotCategory | "";
	quantity: string;
	unit: QuantityUnit | "";
	divisible: boolean;
	use_by_date: string;
	allergens: Allergen[];
	storage: Storage | "";
	pickup_start: string;
	pickup_end: string;
};

export const emptyLotValues: LotFormValues = {
	title: "",
	category: "",
	quantity: "",
	unit: "",
	divisible: true,
	use_by_date: "",
	allergens: [],
	storage: "",
	pickup_start: "",
	pickup_end: "",
};

const required = (message: string) =>
	z.string().min(1, { error: message, abort: true });

const instant = (localDateTime: string) =>
	Date.parse(localDateTimeToIso(localDateTime));

// End of the use-by day in Lyon: midnight of the next day. The API ends that day at midnight UTC,
// one or two hours later, so a window the form accepts is never refused.
function endOfDay(date: string): number {
	const [year, month, day] = date.split("-").map(Number);
	const nextDay = new Date(Date.UTC(year, month - 1, day + 1));
	return instant(`${nextDay.toISOString().slice(0, 10)}T00:00`);
}

// The rules comparing fields run as soon as those fields are filled in, even while another field
// is invalid: otherwise zod skips them, and their error would only show at the next attempt.
function filled(...fields: (keyof LotFormValues)[]) {
	return ({ value }: { value: unknown }) =>
		fields.every((field) => {
			const fieldValue = (value as Partial<LotFormValues>)[field];
			return typeof fieldValue === "string" && fieldValue !== "";
		});
}

// First step of the form: what is given.
const foodShape = {
	title: z
		.string()
		.trim()
		.min(3, "Le titre doit contenir au moins 3 caractères.")
		.max(120, "Le titre doit contenir au plus 120 caractères."),
	category: z.enum(LOT_CATEGORIES, "Choisissez une catégorie."),
	quantity: quantityField,
	unit: z.enum(QUANTITY_UNITS, "Choisissez une unité."),
	divisible: z.boolean(),
	allergens: z.array(z.enum(ALLERGENS)),
	storage: z.enum(STORAGES, "Choisissez le mode de conservation."),
};

/** Validation of the first step alone, checked before going on to the pickup. */
export const foodSchema = z.object({
	...foodShape,
	use_by_date: z.string(),
	pickup_start: z.string(),
	pickup_end: z.string(),
});

/**
 * Publish form validation (rules of `LotCreate` in the API contract). Its output is the body of
 * `POST /lots`, with the pickup window in UTC.
 */
export const lotSchema = z
	.object({
		...foodShape,
		use_by_date: required("Indiquez la date limite de consommation.").refine(
			(date) => date >= localToday(),
			"La date limite de consommation est déjà passée.",
		),
		pickup_start: required("Indiquez le début du créneau."),
		pickup_end: required("Indiquez la fin du créneau."),
	})
	.refine((lot) => instant(lot.pickup_end) > instant(lot.pickup_start), {
		path: ["pickup_end"],
		error: "La fin du créneau doit être après son début.",
		when: filled("pickup_start", "pickup_end"),
	})
	.refine(
		// A use-by date already passed has its own error: the window is not checked against it.
		(lot) =>
			lot.use_by_date < localToday() ||
			instant(lot.pickup_end) <= endOfDay(lot.use_by_date),
		{
			path: ["pickup_end"],
			error:
				"Le créneau doit se terminer au plus tard le jour de la date limite de consommation.",
			when: filled("use_by_date", "pickup_end"),
		},
	)
	.refine((lot) => instant(lot.pickup_end) > Date.now(), {
		path: ["pickup_end"],
		error: "La fin du créneau est déjà passée.",
		when: filled("pickup_end"),
	})
	.transform(
		(lot): LotCreate => ({
			...lot,
			pickup_start: localDateTimeToIso(lot.pickup_start),
			pickup_end: localDateTimeToIso(lot.pickup_end),
		}),
	);
