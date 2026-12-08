import { afterEach, describe, expect, it, vi } from "vitest";

import {
	daysFromToday,
	localDate,
	localDateTimeToIso,
	localToday,
} from "@/lib/local-time";

afterEach(() => {
	vi.useRealTimers();
});

describe("localToday", () => {
	it("is the date in Lyon, even while it is still the day before in UTC", () => {
		vi.useFakeTimers({ toFake: ["Date"] });
		vi.setSystemTime(new Date("2026-12-08T23:30:00Z"));

		expect(localToday()).toBe("2026-12-09");
	});
});

describe("localDate", () => {
	it("is the day of an instant in Lyon", () => {
		expect(localDate("2026-12-08T22:30:00Z")).toBe("2026-12-08");
		expect(localDate("2026-12-08T23:30:00Z")).toBe("2026-12-09");
	});
});

describe("daysFromToday", () => {
	it("counts the days from today in Lyon to a date", () => {
		const now = new Date("2026-12-08T23:30:00Z"); // 9 December, 00:30 in Lyon
		expect(daysFromToday("2026-12-09", now)).toBe(0);
		expect(daysFromToday("2026-12-10", now)).toBe(1);
		expect(daysFromToday("2026-12-08", now)).toBe(-1);
		expect(daysFromToday("2027-01-01", now)).toBe(23);
	});
});

describe("localDateTimeToIso", () => {
	it("reads a winter time, one hour ahead of UTC", () => {
		expect(localDateTimeToIso("2026-12-08T14:00")).toBe(
			"2026-12-08T13:00:00.000Z",
		);
	});

	it("reads a summer time, two hours ahead of UTC", () => {
		expect(localDateTimeToIso("2026-07-01T14:00")).toBe(
			"2026-07-01T12:00:00.000Z",
		);
	});

	it("uses the summer offset right after the clocks go forward", () => {
		// On 29 March 2026, 02:00 becomes 03:00 in Lyon.
		expect(localDateTimeToIso("2026-03-29T03:30")).toBe(
			"2026-03-29T01:30:00.000Z",
		);
	});
});
