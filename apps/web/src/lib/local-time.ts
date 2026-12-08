// Everyone reads and types pickup times in Lyon time, so the supplier and the association agree on
// the hour even if a device is set to another time zone.
export const TIME_ZONE = "Europe/Paris";

const parts = new Intl.DateTimeFormat("en-US", {
	timeZone: TIME_ZONE,
	year: "numeric",
	month: "2-digit",
	day: "2-digit",
	hour: "2-digit",
	minute: "2-digit",
	second: "2-digit",
	hourCycle: "h23",
});

function wallClock(date: Date) {
	const values = Object.fromEntries(
		parts.formatToParts(date).map(({ type, value }) => [type, value]),
	);
	return {
		date: `${values.year}-${values.month}-${values.day}`,
		utcMs: Date.UTC(
			Number(values.year),
			Number(values.month) - 1,
			Number(values.day),
			Number(values.hour),
			Number(values.minute),
			Number(values.second),
		),
	};
}

/** The day of an instant in Lyon, as `YYYY-MM-DD`. */
export function localDate(instant: Date | string): string {
	return wallClock(new Date(instant)).date;
}

/** Today's date in Lyon, as `YYYY-MM-DD` (the value of a date input). */
export function localToday(): string {
	return localDate(new Date());
}

/** Days from today in Lyon to a calendar date: 0 today, 1 tomorrow, -1 yesterday. */
export function daysFromToday(date: string, now = new Date()): number {
	const midnight = (day: string) => Date.parse(`${day}T00:00:00Z`);
	return Math.round((midnight(date) - midnight(localDate(now))) / 86_400_000);
}

/**
 * Instant of a Lyon date and time typed in a `datetime-local` input (`YYYY-MM-DDTHH:mm`), as an
 * ISO string in UTC.
 */
export function localDateTimeToIso(value: string): string {
	const [date, time] = value.split("T");
	const [year, month, day] = date.split("-").map(Number);
	const [hour, minute] = time.split(":").map(Number);
	const typed = Date.UTC(year, month - 1, day, hour, minute);

	const offset = (instant: number) =>
		wallClock(new Date(instant)).utcMs - instant;
	// The offset depends on the instant itself: the second pass corrects the first guess on the
	// days the clocks change.
	const guess = typed - offset(typed);
	return new Date(typed - offset(guess)).toISOString();
}
