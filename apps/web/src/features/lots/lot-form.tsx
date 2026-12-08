import { revalidateLogic, useForm } from "@tanstack/react-form";
import type { ReactNode } from "react";

import { BoundTextField, firstError } from "@/components/bound-fields";
import {
	CheckboxField,
	CheckboxPillsField,
	ChoiceField,
	FormAlert,
	SelectField,
	SubmitButton,
} from "@/components/form-controls";
import {
	ALLERGEN_LABELS,
	LOT_CATEGORY_LABELS,
	QUANTITY_UNIT_LABELS,
	STORAGE_LABELS,
} from "@/lib/labels";
import { localToday } from "@/lib/local-time";

import { emptyLotValues, lotSchema } from "./lot-schema";
import {
	ALLERGENS,
	LOT_CATEGORIES,
	type LotCreate,
	QUANTITY_UNITS,
	STORAGES,
} from "./lots-api";

function optionsOf<T extends string>(
	values: readonly T[],
	labels: Record<T, string>,
) {
	return values.map((value) => ({ value, label: labels[value] }));
}

const CATEGORY_OPTIONS = optionsOf(LOT_CATEGORIES, LOT_CATEGORY_LABELS);
const UNIT_OPTIONS = optionsOf(QUANTITY_UNITS, QUANTITY_UNIT_LABELS);
const STORAGE_OPTIONS = optionsOf(STORAGES, STORAGE_LABELS);
const ALLERGEN_OPTIONS = optionsOf(ALLERGENS, ALLERGEN_LABELS);

const sectionTitleClass = "text-xl font-bold tracking-[-0.02em]";

type LotFormProps = {
	// Error of the whole request, shown next to the submit button.
	error?: ReactNode;
	// While the returned promise is pending, the submit button is disabled.
	onSubmit: (lot: LotCreate) => void | Promise<void>;
};

/** Form to publish a lot: what is given, then when associations can collect it. */
export function LotForm({ error, onSubmit }: LotFormProps) {
	const form = useForm({
		defaultValues: emptyLotValues,
		// Validate on submit first, then on every change so an error goes away as soon as it is fixed.
		validationLogic: revalidateLogic(),
		validators: { onDynamic: lotSchema },
		onSubmit: ({ value }) => onSubmit(lotSchema.parse(value)),
	});
	const today = localToday();

	return (
		<form
			noValidate
			className="flex flex-col gap-10"
			onSubmit={(e) => {
				e.preventDefault();
				void form.handleSubmit();
			}}
		>
			<section aria-labelledby="lot-food" className="flex flex-col gap-5">
				<h2 id="lot-food" className={sectionTitleClass}>
					Les denrées
				</h2>

				<form.Field name="title">
					{(field) => (
						<BoundTextField
							field={field}
							idPrefix="lot"
							label="Titre"
							placeholder="Hachis parmentier"
							autoComplete="off"
						/>
					)}
				</form.Field>

				<form.Field name="category">
					{(field) => (
						<SelectField
							id="lot-category"
							name={field.name}
							label="Catégorie"
							placeholder="Choisir…"
							options={CATEGORY_OPTIONS}
							value={field.state.value}
							onBlur={field.handleBlur}
							onChange={(value) => field.handleChange(value)}
							error={firstError(field)}
						/>
					)}
				</form.Field>

				<div className="grid gap-5 sm:grid-cols-2">
					<form.Field name="quantity">
						{(field) => (
							<BoundTextField
								field={field}
								idPrefix="lot"
								label="Quantité"
								// Decimal keypad on mobile; "3,5" is accepted as well as "3.5".
								inputMode="decimal"
								placeholder="30"
								autoComplete="off"
							/>
						)}
					</form.Field>

					<form.Field name="unit">
						{(field) => (
							<ChoiceField
								name="lot-unit"
								legend="Unité"
								options={UNIT_OPTIONS}
								value={field.state.value}
								onChange={(value) => field.handleChange(value)}
								onBlur={field.handleBlur}
								error={firstError(field)}
							/>
						)}
					</form.Field>
				</div>

				<form.Field name="divisible">
					{(field) => (
						<CheckboxField
							id="lot-divisible"
							label="Lot divisible"
							hint="Plusieurs associations peuvent s'en partager une partie. Décochez si une seule association doit tout prendre."
							checked={field.state.value}
							onChange={(checked) => field.handleChange(checked)}
							onBlur={field.handleBlur}
						/>
					)}
				</form.Field>

				<form.Field name="storage">
					{(field) => (
						<ChoiceField
							name="lot-storage"
							legend="Conservation"
							options={STORAGE_OPTIONS}
							value={field.state.value}
							onChange={(value) => field.handleChange(value)}
							onBlur={field.handleBlur}
							error={firstError(field)}
						/>
					)}
				</form.Field>

				<form.Field name="allergens">
					{(field) => (
						<CheckboxPillsField
							name="lot-allergens"
							legend="Allergènes"
							hint="Cochez ceux que contiennent les denrées."
							options={ALLERGEN_OPTIONS}
							value={field.state.value}
							onChange={(value) => field.handleChange(value)}
							onBlur={field.handleBlur}
						/>
					)}
				</form.Field>
			</section>

			<section aria-labelledby="lot-pickup" className="flex flex-col gap-5">
				<div>
					<h2 id="lot-pickup" className={sectionTitleClass}>
						La collecte
					</h2>
					<p className="mt-1 text-sm leading-snug text-cream/70">
						Les associations choisiront leur heure de passage dans ce créneau.
					</p>
				</div>

				<form.Field name="use_by_date">
					{(field) => (
						<BoundTextField
							field={field}
							idPrefix="lot"
							label="Date limite de consommation"
							type="date"
							min={today}
						/>
					)}
				</form.Field>

				<div className="grid gap-5 sm:grid-cols-2">
					<form.Field name="pickup_start">
						{(field) => (
							<BoundTextField
								field={field}
								idPrefix="lot"
								label="Début du créneau"
								type="datetime-local"
								min={`${today}T00:00`}
							/>
						)}
					</form.Field>
					<form.Field name="pickup_end">
						{(field) => (
							<BoundTextField
								field={field}
								idPrefix="lot"
								label="Fin du créneau"
								type="datetime-local"
								min={`${today}T00:00`}
							/>
						)}
					</form.Field>
				</div>
			</section>

			{/* The error sits next to the submit button, where the user is looking. */}
			<div className="flex flex-col gap-3">
				{error && <FormAlert>{error}</FormAlert>}
				<form.Subscribe selector={(state) => state.isSubmitting}>
					{(isSubmitting) => (
						<SubmitButton
							pending={isSubmitting}
							pendingLabel="Publication…"
							className="sm:w-auto sm:min-w-72 sm:self-end"
						>
							Publier le lot
						</SubmitButton>
					)}
				</form.Subscribe>
			</div>
		</form>
	);
}
