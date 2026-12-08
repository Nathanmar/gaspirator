import type { Address } from "@/features/auth/auth-api";
import type { QuantityUnit } from "@/features/lots/lots-api";

import { daysFromToday, localDate, TIME_ZONE } from "./local-time";

const NBSP = " ";

const distance = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 1 });
const quantity = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 2 });
const day = new Intl.DateTimeFormat("fr-FR", {
	weekday: "short",
	day: "numeric",
	month: "short",
	timeZone: TIME_ZONE,
});
const time = new Intl.DateTimeFormat("fr-FR", {
	hour: "2-digit",
	minute: "2-digit",
	timeZone: TIME_ZONE,
});

const UNITS: Record<QuantityUnit, { one: string; many: string }> = {
	portions: { one: "portion", many: "portions" },
	kg: { one: "kg", many: "kg" },
	pieces: { one: "pièce", many: "pièces" },
};

export function formatDistance(km: number): string {
	if (km < 1) return `${Math.round(km * 1000)}${NBSP}m`;
	return `${distance.format(km)}${NBSP}km`;
}

/** A quantity without its unit: "3,5". */
export function formatAmount(amount: number): string {
	return quantity.format(amount);
}

export function formatQuantity(amount: number, unit: QuantityUnit): string {
	// In French, the singular goes up to 2 excluded ("1,5 portion").
	const label = amount < 2 ? UNITS[unit].one : UNITS[unit].many;
	return `${formatAmount(amount)}${NBSP}${label}`;
}

export function formatTime(iso: string): string {
	return time.format(new Date(iso));
}

export function formatDateTime(iso: string): string {
	const date = new Date(iso);
	return `${day.format(date)} à ${time.format(date)}`;
}

export function formatPickupWindow(startIso: string, endIso: string): string {
	const start = new Date(startIso);
	const end = new Date(endIso);
	if (start.getTime() === end.getTime()) return formatDateTime(startIso);
	if (day.format(start) === day.format(end)) {
		return `${day.format(start)}, entre ${time.format(start)} et ${time.format(end)}`;
	}
	return `du ${formatDateTime(startIso)} au ${formatDateTime(endIso)}`;
}

/** How soon an instant is: "aujourd'hui à 14:00", "demain à 09:00", or its day. */
export function formatSoon(iso: string, now = new Date()): string {
	const date = new Date(iso);
	const days = daysFromToday(localDate(date), now);
	if (days === 0) return `aujourd'hui à ${time.format(date)}`;
	if (days === 1) return `demain à ${time.format(date)}`;
	return formatDateTime(iso);
}

const month = new Intl.DateTimeFormat("fr-FR", {
	month: "long",
	year: "numeric",
	timeZone: TIME_ZONE,
});

export function formatMonth(iso: string): string {
	const label = month.format(new Date(iso));
	return label.charAt(0).toUpperCase() + label.slice(1);
}

export function pluralize(count: number, one: string, many: string): string {
	return `${count} ${count > 1 ? many : one}`;
}

// A calendar date (use-by date) has no time: read in UTC, it never moves to the day before.
const calendarDay = new Intl.DateTimeFormat("fr-FR", {
	weekday: "short",
	day: "numeric",
	month: "short",
	timeZone: "UTC",
});

export function formatDate(isoDate: string): string {
	return calendarDay.format(new Date(`${isoDate}T00:00:00Z`));
}

/** How soon a use-by date is: "aujourd'hui", "demain", or its day. */
export function formatUseBy(date: string, now = new Date()): string {
	const days = daysFromToday(date, now);
	if (days === 0) return "aujourd'hui";
	if (days === 1) return "demain";
	return formatDate(date);
}

export function formatPickupCode(code: string): string {
	return `${code.slice(0, 3)}${NBSP}${code.slice(3)}`;
}

export function formatAddress({ street, postal_code, city }: Address): string {
	return `${street}, ${postal_code} ${city}`;
}

const elapsed = new Intl.RelativeTimeFormat("fr-FR", { numeric: "always" });

/** How long ago an instant was: "il y a 30 minutes", "hier", "il y a 3 jours". */
export function formatElapsed(iso: string, now = Date.now()): string {
	const minutes = Math.floor((now - Date.parse(iso)) / 60_000);
	if (minutes < 1) return "à l'instant";
	if (minutes < 60) return elapsed.format(-minutes, "minute");
	const hours = Math.floor(minutes / 60);
	if (hours < 24) return elapsed.format(-hours, "hour");
	const days = Math.floor(hours / 24);
	return days === 1 ? "hier" : elapsed.format(-days, "day");
}

/** A SIRET grouped as its SIREN (3 × 3 digits) then its NIC; an RNA number as it is. */
export function formatLegalId(legalId: string): string {
	if (!/^\d{14}$/.test(legalId)) return legalId;
	return [
		legalId.slice(0, 3),
		legalId.slice(3, 6),
		legalId.slice(6, 9),
		legalId.slice(9),
	].join(NBSP);
}
