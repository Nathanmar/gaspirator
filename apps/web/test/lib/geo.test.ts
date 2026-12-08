import { describe, expect, it } from "vitest";

import { directionsUrl, distanceKm } from "@/lib/geo";

const paris = { latitude: 48.8566, longitude: 2.3522 };
const lyon = { latitude: 45.764, longitude: 4.8357 };

describe("distanceKm", () => {
	it("is zero from a place to itself", () => {
		expect(distanceKm(paris, paris)).toBe(0);
	});

	it("measures the distance as the crow flies", () => {
		expect(distanceKm(paris, lyon)).toBeCloseTo(391.5, 0);
		expect(distanceKm(lyon, paris)).toBeCloseTo(391.5, 0);
	});
});

describe("directionsUrl", () => {
	it("opens the directions to the place in Google Maps", () => {
		expect(directionsUrl(lyon)).toBe(
			"https://www.google.com/maps/dir/?api=1&destination=45.764,4.8357",
		);
	});
});
