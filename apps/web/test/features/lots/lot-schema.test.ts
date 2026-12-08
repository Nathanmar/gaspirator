import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
	emptyLotValues,
	type LotFormValues,
	lotSchema,
} from "@/features/lots/lot-schema";

import { lotCreate, lotFormValues, NOW } from "../../fixtures/lots";

beforeEach(() => {
	vi.useFakeTimers({ toFake: ["Date"] });
	vi.setSystemTime(NOW);
});

afterEach(() => {
	vi.useRealTimers();
});

/** Error messages of the form, by field. */
function errorsFor(overrides: Partial<LotFormValues>) {
	const result = lotSchema.safeParse({ ...lotFormValues, ...overrides });
	if (result.success) return {};
	return Object.fromEntries(
		result.error.issues.map((issue) => [issue.path.join("."), issue.message]),
	);
}

describe("lotSchema", () => {
	it("turns the form into the body of POST /lots, with the times in UTC", () => {
		expect(lotSchema.parse(lotFormValues)).toEqual(lotCreate);
	});

	it("reads a decimal quantity written with a comma", () => {
		expect(lotSchema.parse({ ...lotFormValues, quantity: "3,5" })).toEqual({
			...lotCreate,
			quantity: 3.5,
		});
	});

	it("names every field left empty", () => {
		expect(errorsFor(emptyLotValues)).toEqual({
			title: "Le titre doit contenir au moins 3 caractères.",
			category: "Choisissez une catégorie.",
			quantity: "Indiquez la quantité.",
			unit: "Choisissez une unité.",
			storage: "Choisissez le mode de conservation.",
			use_by_date: "Indiquez la date limite de consommation.",
			pickup_start: "Indiquez le début du créneau.",
			pickup_end: "Indiquez la fin du créneau.",
		});
	});

	it("starts with a divisible lot and no allergen", () => {
		expect(emptyLotValues.divisible).toBe(true);
		expect(emptyLotValues.allergens).toEqual([]);
	});

	it("refuses a title longer than 120 characters", () => {
		expect(errorsFor({ title: "a".repeat(121) })).toEqual({
			title: "Le titre doit contenir au plus 120 caractères.",
		});
	});

	it.each(["0", "-2", "0,0"])("refuses the quantity %s", (quantity) => {
		expect(errorsFor({ quantity })).toEqual({
			quantity: "La quantité doit être supérieure à 0.",
		});
	});

	it("refuses a quantity that is not a number", () => {
		expect(errorsFor({ quantity: "trente" })).toEqual({
			quantity: "Saisissez un nombre, par exemple 12 ou 3,5.",
		});
	});

	it("refuses more decimals than the API keeps", () => {
		expect(errorsFor({ quantity: "1,2345" })).toEqual({
			quantity: "La quantité peut avoir au plus 3 décimales.",
		});
	});

	it("refuses a quantity too big for the API", () => {
		expect(errorsFor({ quantity: "1000000000" })).toEqual({
			quantity: "La quantité est trop grande.",
		});
	});

	it("refuses a use-by date already passed, but accepts today", () => {
		expect(
			errorsFor({
				use_by_date: "2026-11-01",
				pickup_start: "2026-11-02T11:00",
				pickup_end: "2026-11-02T12:00",
			}),
		).toEqual({
			use_by_date: "La date limite de consommation est déjà passée.",
		});
		expect(
			errorsFor({
				use_by_date: "2026-11-02",
				pickup_start: "2026-11-02T11:00",
				pickup_end: "2026-11-02T12:00",
			}),
		).toEqual({});
	});

	it("refuses a pickup window that does not end after it starts", () => {
		expect(errorsFor({ pickup_end: "2026-11-03T14:00" })).toEqual({
			pickup_end: "La fin du créneau doit être après son début.",
		});
		expect(errorsFor({ pickup_end: "2026-11-03T13:00" })).toEqual({
			pickup_end: "La fin du créneau doit être après son début.",
		});
	});

	it("refuses a pickup window that ends after the use-by day", () => {
		expect(errorsFor({ pickup_end: "2026-11-05T00:30" })).toEqual({
			pickup_end:
				"Le créneau doit se terminer au plus tard le jour de la date limite de consommation.",
		});
		expect(errorsFor({ pickup_end: "2026-11-04T23:30" })).toEqual({});
	});

	it("refuses a pickup window that has already ended", () => {
		// 09:30 in Lyon, half an hour ago.
		expect(
			errorsFor({
				pickup_start: "2026-11-02T08:00",
				pickup_end: "2026-11-02T09:30",
			}),
		).toEqual({
			pickup_end: "La fin du créneau est déjà passée.",
		});
	});
});
