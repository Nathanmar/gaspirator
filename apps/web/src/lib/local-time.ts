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

/** Today's date in Lyon, as `YYYY-MM-DD` (the value of a date input). */
export function localToday(): string {
	return wallClock(new Date()).date;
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
