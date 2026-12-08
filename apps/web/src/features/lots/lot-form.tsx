import { revalidateLogic, useForm } from "@tanstack/react-form";
import { ArrowLeft } from "lucide-react";
import { type ReactNode, useEffect, useRef, useState } from "react";

import { BoundTextField, firstError } from "@/components/bound-fields";
import {
	ArrowBadge,
	CheckboxField,
	CheckboxPillsField,
	ChoiceField,
	FormAlert,
	primaryButtonClass,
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
import { cn } from "@/lib/utils";

import { emptyLotValues, foodSchema, lotSchema } from "./lot-schema";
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

const sectionTitleClass =
	"text-xl font-semibold tracking-[-0.02em] outline-none";

const STEPS = ["Les denrées", "La collecte"] as const;
// Titles of the steps, focused when the step shows.
const STEP_TITLE_IDS = ["lot-food", "lot-pickup"];

type LotFormProps = {
	// Title of the page, above the steps.
	header: ReactNode;
	// Error of the whole request, shown next to the submit button.
	error?: ReactNode;
	// While the returned promise is pending, the submit button is disabled.
	onSubmit: (lot: LotCreate) => void | Promise<void>;
	// Called on each change of step: an error of the last request no longer applies.
	onStepChange?: () => void;
};

/** Form to publish a lot, in two steps: what is given, then when associations can collect it. */
export function LotForm({
	header,
	error,
	onSubmit,
	onStepChange,
}: LotFormProps) {
	const [step, setStep] = useState(0);
	const [direction, setDirection] = useState<"next" | "back">("next");
	const moved = useRef(false);

	const form = useForm({
		defaultValues: emptyLotValues,
		// Validate on submit first, then on every change so an error goes away as soon as it is fixed.
		validationLogic: revalidateLogic(),
		// The first step checks its own fields only, so "Suivant" does not complain about the pickup.
		validators: {
			onDynamic: ({ formApi }) =>
				formApi.parseValuesWithSchema(step === 0 ? foodSchema : lotSchema),
		},
		onSubmit: ({ value }) => {
			if (step === 0) {
				// The pickup starts clean: its errors show at its own submit, not at the first keystroke.
				form.reset(value, { keepDefaultValues: true });
				goTo(1);
				return;
			}
			return onSubmit(lotSchema.parse(value));
		},
	});
	const today = localToday();

	function goTo(next: number) {
		moved.current = true;
		onStepChange?.();
		setDirection(next > step ? "next" : "back");
		setStep(next);
	}

	// Keyboard and screen reader users land on the title of the new step.
	useEffect(() => {
		if (moved.current) document.getElementById(STEP_TITLE_IDS[step])?.focus();
	}, [step]);

	return (
		<form
			noValidate
			className="mx-auto flex w-full max-w-3xl flex-col gap-8"
			onSubmit={(e) => {
				e.preventDefault();
				void form.handleSubmit();
			}}
		>
			{header}

			<ol aria-label="Étapes" className="grid grid-cols-2 gap-4">
				{STEPS.map((label, index) => (
					<li
						key={label}
						aria-current={index === step ? "step" : undefined}
						className="flex flex-col gap-3"
					>
						<span className="h-1 overflow-hidden rounded-full bg-cream/10">
							<span
								className={cn(
									"block h-full origin-left bg-lime transition-transform duration-500 ease-out",
									index <= step ? "scale-x-100" : "scale-x-0",
								)}
							/>
						</span>
						<span
							className={cn(
								"text-sm font-semibold transition-colors duration-300",
								index === step ? "text-cream" : "text-cream/50",
							)}
						>
							<span className="text-lime tabular-nums">{index + 1}.</span>{" "}
							{label}
						</span>
					</li>
				))}
			</ol>

			<div
				key={step}
				className={cn(
					"flex flex-col gap-8",
					direction === "next"
						? "motion-safe:animate-[step-in-next_400ms_cubic-bezier(0.22,1,0.36,1)]"
						: "motion-safe:animate-[step-in-back_400ms_cubic-bezier(0.22,1,0.36,1)]",
				)}
			>
				{step === 0 ? (
					<section aria-labelledby="lot-food" className="flex flex-col gap-5">
						<h2 id="lot-food" tabIndex={-1} className={sectionTitleClass}>
							Les denrées
						</h2>

						<div className="grid gap-5 sm:grid-cols-2">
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
						</div>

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

						<div className="flex justify-end">
							<button
								type="submit"
								className={cn(primaryButtonClass, "sm:w-auto sm:gap-8")}
							>
								Suivant
								<ArrowBadge />
							</button>
						</div>
					</section>
				) : (
					<section aria-labelledby="lot-pickup" className="flex flex-col gap-5">
						<div>
							<h2 id="lot-pickup" tabIndex={-1} className={sectionTitleClass}>
								La collecte
							</h2>
							<p className="mt-1 text-cream/70">
								Les associations choisiront leur heure de passage dans ce
								créneau.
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

						{/* The error sits next to the submit button, where the user is looking. */}
						{error && <FormAlert>{error}</FormAlert>}
						<div className="flex flex-col-reverse gap-4 sm:flex-row sm:items-center sm:justify-between">
							<button
								type="button"
								onClick={() => goTo(0)}
								className="inline-flex items-center justify-center gap-2 text-sm font-semibold text-cream/70 transition-colors hover:text-cream"
							>
								<ArrowLeft aria-hidden="true" className="size-4" />
								Les denrées
							</button>
							<form.Subscribe selector={(state) => state.isSubmitting}>
								{(isSubmitting) => (
									<SubmitButton
										pending={isSubmitting}
										pendingLabel="Publication…"
										className="sm:w-auto sm:gap-8"
									>
										Publier le lot
									</SubmitButton>
								)}
							</form.Subscribe>
						</div>
					</section>
				)}
			</div>
		</form>
	);
}
