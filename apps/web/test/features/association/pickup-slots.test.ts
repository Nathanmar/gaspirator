import { describe, expect, it } from "vitest";

import { pickupSlots } from "@/features/association/pickup-slots";

const at = (iso: string) => new Date(iso);

describe("pickupSlots", () => {
	it("offers every quarter of an hour of the window, both ends included", () => {
		const slots = pickupSlots(
			"2026-11-03T13:00:00Z",
			"2026-11-03T15:00:00Z",
			at("2026-11-02T09:00:00Z"),
		);

		expect(slots).toHaveLength(9);
		expect(slots[0]).toBe("2026-11-03T13:00:00.000Z");
		expect(slots[1]).toBe("2026-11-03T13:15:00.000Z");
		expect(slots.at(-1)).toBe("2026-11-03T15:00:00.000Z");
	});

	it("leaves out the times already passed", () => {
		const slots = pickupSlots(
			"2026-11-03T13:00:00Z",
			"2026-11-03T15:00:00Z",
			at("2026-11-03T13:20:00Z"),
		);

		expect(slots[0]).toBe("2026-11-03T13:30:00.000Z");
		expect(slots).toHaveLength(7);
	});

	it("keeps the exact start and end of a window off the quarter hours", () => {
		expect(
			pickupSlots(
				"2026-11-03T13:05:00Z",
				"2026-11-03T13:40:00Z",
				at("2026-11-02T09:00:00Z"),
			),
		).toEqual([
			"2026-11-03T13:05:00.000Z",
			"2026-11-03T13:15:00.000Z",
			"2026-11-03T13:30:00.000Z",
			"2026-11-03T13:40:00.000Z",
		]);
	});

	it("offers nothing once the window has ended", () => {
		expect(
			pickupSlots(
				"2026-11-03T13:00:00Z",
				"2026-11-03T15:00:00Z",
				at("2026-11-03T16:00:00Z"),
			),
		).toEqual([]);
	});
});
