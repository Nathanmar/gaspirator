const STEP_MS = 15 * 60_000;

/**
 * Pickup times offered in a window: its start, every quarter of an hour, its end (the API takes
 * both ends), never in the past. Lyon is a whole number of hours from UTC, so a quarter of an hour
 * in UTC is one in Lyon too.
 */
export function pickupSlots(
	start: string,
	end: string,
	now = new Date(),
): string[] {
	const from = Date.parse(start);
	const to = Date.parse(end);
	const times = new Set([from, to]);
	for (
		let time = Math.ceil(from / STEP_MS) * STEP_MS;
		time < to;
		time += STEP_MS
	) {
		times.add(time);
	}
	return [...times]
		.filter((time) => time >= now.getTime())
		.sort((a, b) => a - b)
		.map((time) => new Date(time).toISOString());
}
