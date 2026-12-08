import { describe, expect, it } from "vitest";

import {
	formatDate,
	formatDateTime,
	formatDistance,
	formatElapsed,
	formatLegalId,
	formatMonth,
	formatPickupCode,
	formatPickupWindow,
	formatQuantity,
	formatSoon,
	formatUseBy,
} from "@/lib/format";

// French typography puts non-breaking spaces before units: compare with plain spaces.
const plain = (text: string) => text.replace(/\s/g, " ");

describe("formatDistance", () => {
	it("gives short distances in metres", () => {
		expect(plain(formatDistance(0.35))).toBe("350 m");
	});

	it("gives other distances in kilometres, to one decimal", () => {
		expect(plain(formatDistance(4.267))).toBe("4,3 km");
		expect(plain(formatDistance(12))).toBe("12 km");
	});
});

describe("formatQuantity", () => {
	it("writes the unit of the lot in French", () => {
		expect(plain(formatQuantity(12, "portions"))).toBe("12 portions");
		expect(plain(formatQuantity(3.5, "kg"))).toBe("3,5 kg");
		expect(plain(formatQuantity(24, "pieces"))).toBe("24 pièces");
	});

	it("keeps portions and pieces singular for one", () => {
		expect(plain(formatQuantity(1, "portions"))).toBe("1 portion");
		expect(plain(formatQuantity(1, "pieces"))).toBe("1 pièce");
	});
});

describe("formatDateTime", () => {
	it("shows the time in Lyon, whatever the time zone of the device", () => {
		expect(plain(formatDateTime("2026-11-03T14:15:00Z"))).toBe(
			"mar. 3 nov. à 15:15",
		);
		expect(plain(formatDateTime("2026-07-03T14:15:00Z"))).toBe(
			"ven. 3 juil. à 16:15",
		);
	});
});

describe("formatPickupWindow", () => {
	it("gives the time range of a window within one day", () => {
		expect(
			plain(formatPickupWindow("2026-11-03T13:00:00Z", "2026-11-03T15:00:00Z")),
		).toBe("mar. 3 nov., entre 14:00 et 16:00");
	});

	it("gives a single time when the window starts and ends together", () => {
		expect(
			plain(formatPickupWindow("2026-11-03T13:00:00Z", "2026-11-03T13:00:00Z")),
		).toBe("mar. 3 nov. à 14:00");
	});

	it("gives both days of a window over midnight in Lyon", () => {
		expect(
			plain(formatPickupWindow("2026-11-03T21:00:00Z", "2026-11-04T08:00:00Z")),
		).toBe("du mar. 3 nov. à 22:00 au mer. 4 nov. à 09:00");
	});
});

describe("formatMonth", () => {
	it("gives the month in Lyon, capitalised for a heading", () => {
		expect(formatMonth("2026-11-01T17:05:00Z")).toBe("Novembre 2026");
		// 23:30 UTC on 31 October is already November in Lyon.
		expect(formatMonth("2026-10-31T23:30:00Z")).toBe("Novembre 2026");
	});
});

describe("formatDate", () => {
	it("gives the day of a calendar date, such as a use-by date", () => {
		expect(plain(formatDate("2026-11-04"))).toBe("mer. 4 nov.");
	});
});

describe("formatSoon", () => {
	// Monday 2 November 2026, 10:00 in Lyon.
	const now = new Date("2026-11-02T09:00:00Z");

	it.each([
		["2026-11-02T13:00:00Z", "aujourd'hui à 14:00"],
		["2026-11-03T13:00:00Z", "demain à 14:00"],
		["2026-11-05T13:00:00Z", "jeu. 5 nov. à 14:00"],
	])("tells how soon %s is", (iso, expected) => {
		expect(plain(formatSoon(iso, now))).toBe(expected);
	});

	it("goes by the day in Lyon, not in UTC", () => {
		// 23:30 UTC is already tomorrow, 00:30, in Lyon.
		expect(plain(formatSoon("2026-11-02T23:30:00Z", now))).toBe(
			"demain à 00:30",
		);
	});
});

describe("formatUseBy", () => {
	const now = new Date("2026-11-02T09:00:00Z");

	it.each([
		["2026-11-02", "aujourd'hui"],
		["2026-11-03", "demain"],
		["2026-11-04", "mer. 4 nov."],
	])("tells how soon the use-by date %s is", (date, expected) => {
		expect(plain(formatUseBy(date, now))).toBe(expected);
	});
});

describe("formatPickupCode", () => {
	it("splits the code in two groups of three digits, easier to read out", () => {
		expect(plain(formatPickupCode("482913"))).toBe("482 913");
	});
});

describe("formatElapsed", () => {
	const now = Date.parse("2026-12-02T09:00:00Z");

	it.each([
		["2026-12-02T08:59:30Z", "à l'instant"],
		["2026-12-02T08:30:00Z", "il y a 30 minutes"],
		["2026-12-02T06:00:00Z", "il y a 3 heures"],
		["2026-12-01T06:00:00Z", "hier"],
		["2026-11-30T09:00:00Z", "il y a 2 jours"],
	])("tells how long ago %s was", (iso, expected) => {
		expect(formatElapsed(iso, now)).toBe(expected);
	});
});

describe("formatLegalId", () => {
	it("groups a SIRET as SIREN then NIC", () => {
		expect(plain(formatLegalId("26750031200017"))).toBe("267 500 312 00017");
	});

	it("leaves an RNA number as it is", () => {
		expect(formatLegalId("W751234567")).toBe("W751234567");
	});
});
