import type { GeoPoint } from "@/features/auth/auth-api";

const EARTH_RADIUS_KM = 6371;

const radians = (degrees: number) => (degrees * Math.PI) / 180;

/** Distance as the crow flies between two places, in km (haversine formula). */
export function distanceKm(from: GeoPoint, to: GeoPoint): number {
	const dLat = radians(to.latitude - from.latitude);
	const dLon = radians(to.longitude - from.longitude);
	const h =
		Math.sin(dLat / 2) ** 2 +
		Math.cos(radians(from.latitude)) *
			Math.cos(radians(to.latitude)) *
			Math.sin(dLon / 2) ** 2;
	return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(h));
}

// Google Maps universal link: opens the app on a phone, the website elsewhere.
export function directionsUrl({ latitude, longitude }: GeoPoint): string {
	return `https://www.google.com/maps/dir/?api=1&destination=${latitude},${longitude}`;
}
