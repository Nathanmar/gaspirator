import { z } from "zod";

// The API stores quantities as NUMERIC(12, 3): 3 decimals, 9 digits before the decimal point.
const MAX_DECIMALS = 3;
const MAX_QUANTITY = 1_000_000_000;

/** A quantity typed in a form, as a number: with a comma ("3,5") as well as with a dot. */
export const quantityField = z.string().transform((value, ctx) => {
	const typed = value.trim().replace(",", ".");
	const fail = (message: string) => {
		ctx.addIssue({ code: "custom", message });
		return z.NEVER;
	};

	if (typed === "") return fail("Indiquez la quantité.");
	if (!/^-?\d+(\.\d+)?$/.test(typed)) {
		return fail("Saisissez un nombre, par exemple 12 ou 3,5.");
	}
	const amount = Number(typed);
	if (amount <= 0) return fail("La quantité doit être supérieure à 0.");
	if ((typed.split(".")[1]?.length ?? 0) > MAX_DECIMALS) {
		return fail(`La quantité peut avoir au plus ${MAX_DECIMALS} décimales.`);
	}
	if (amount >= MAX_QUANTITY) return fail("La quantité est trop grande.");
	return amount;
});
