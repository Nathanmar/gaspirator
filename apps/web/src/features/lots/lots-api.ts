import type { SupplierSummary } from "@/features/auth/auth-api";

export type QuantityUnit = "portions" | "kg" | "pieces";
export type Storage = "ambient" | "refrigerated" | "frozen";

export type LotSummary = {
	id: number;
	title: string;
	unit: QuantityUnit;
	divisible: boolean;
	use_by_date: string;
	storage: Storage;
	pickup_start: string;
	pickup_end: string;
	supplier: SupplierSummary;
};
