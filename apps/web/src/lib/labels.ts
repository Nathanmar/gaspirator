import type { SupplierType } from "@/features/auth/auth-api";
import type {
	Allergen,
	LotCategory,
	LotStatus,
	QuantityUnit,
	Storage,
} from "@/features/lots/lots-api";

export const STORAGE_LABELS: Record<Storage, string> = {
	ambient: "Ambiant",
	refrigerated: "Réfrigéré",
	frozen: "Surgelé",
};

export const LOT_CATEGORY_LABELS: Record<LotCategory, string> = {
	prepared_meal: "Plat cuisiné",
	fresh_produce: "Fruits et légumes",
	dairy: "Produits laitiers",
	meat_fish: "Viande et poisson",
	bakery: "Boulangerie",
	dry_goods: "Épicerie sèche",
	beverages: "Boissons",
	other_food: "Autre denrée",
};

export const QUANTITY_UNIT_LABELS: Record<QuantityUnit, string> = {
	portions: "Portions",
	kg: "Kg",
	pieces: "Pièces",
};

export const ALLERGEN_LABELS: Record<Allergen, string> = {
	gluten: "Gluten",
	crustaceans: "Crustacés",
	eggs: "Œufs",
	fish: "Poisson",
	peanuts: "Arachides",
	soybeans: "Soja",
	milk: "Lait",
	nuts: "Fruits à coque",
	celery: "Céleri",
	mustard: "Moutarde",
	sesame: "Sésame",
	sulphites: "Sulfites",
	lupin: "Lupin",
	molluscs: "Mollusques",
};

export const LOT_STATUS_LABELS: Record<LotStatus, string> = {
	available: "Disponible",
	reserved: "Réservé",
	collected: "Collecté",
	expired: "Expiré",
};

export const SUPPLIER_TYPE_LABELS: Record<SupplierType, string> = {
	canteen: "Cantine",
	hospital: "Hôpital",
	supermarket: "Supermarché",
	other: "Autre",
};
