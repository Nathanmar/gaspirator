import { z } from "zod";

import type { PickupConfirmation } from "./supplier-api";

export type PickupConfirmationFormValues = { pickup_code: string };

/** The code as typed; the association sees it in two groups ("482 913"), so spaces are dropped. */
export const pickupConfirmationSchema: z.ZodType<
	PickupConfirmation,
	PickupConfirmationFormValues
> = z.object({
	pickup_code: z
		.string()
		.transform((code) => code.replace(/\s/g, ""))
		.pipe(
			z
				.string()
				.min(1, { error: "Saisissez le code de collecte.", abort: true })
				.regex(/^\d{6}$/, "Le code compte 6 chiffres."),
		),
});
