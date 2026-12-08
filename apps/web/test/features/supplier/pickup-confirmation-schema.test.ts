import { describe, expect, it } from "vitest";

import { pickupConfirmationSchema } from "@/features/supplier/pickup-confirmation-schema";

function errorsOf(pickup_code: string) {
	const result = pickupConfirmationSchema.safeParse({ pickup_code });
	return result.success
		? []
		: result.error.issues.map((issue) => issue.message);
}

describe("pickupConfirmationSchema", () => {
	it("keeps the 6 digits of the code", () => {
		expect(pickupConfirmationSchema.parse({ pickup_code: "482913" })).toEqual({
			pickup_code: "482913",
		});
	});

	it("drops the spaces, as the code is shown in two groups", () => {
		expect(
			pickupConfirmationSchema.parse({ pickup_code: " 482 913 " }),
		).toEqual({ pickup_code: "482913" });
	});

	it("asks for the code", () => {
		expect(errorsOf("")).toEqual(["Saisissez le code de collecte."]);
	});

	it.each(["48291", "4829134", "48291a"])(
		"refuses %s, which is not 6 digits",
		(code) => {
			expect(errorsOf(code)).toEqual(["Le code compte 6 chiffres."]);
		},
	);
});
